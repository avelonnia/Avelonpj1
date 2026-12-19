-- Suite de tests d'intégration SQL : RLS, Isolation multi-tenant, Immuabilité sélective & RPCs
-- Exécutable via psql sur Supabase dev/staging ou sur un conteneur PostgreSQL avec les schémas auth/storage stubbés.

BEGIN;

-- 1. Vérifier que les 15 tables publiques ont bien RLS activé et une policy SELECT
DO $$
DECLARE
  v_missing_rls text[];
  v_missing_select text[];
BEGIN
  SELECT array_agg(c.relname)
  INTO v_missing_rls
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'r'
    AND NOT c.relrowsecurity;

  IF v_missing_rls IS NOT NULL THEN
    RAISE EXCEPTION 'Tables publiques sans RLS : %', v_missing_rls;
  END IF;

  SELECT array_agg(t.tablename)
  INTO v_missing_select
  FROM pg_tables t
  WHERE t.schemaname = 'public'
    AND NOT EXISTS (
      SELECT 1 FROM pg_policies p
      WHERE p.schemaname = 'public'
        AND p.tablename = t.tablename
        AND p.cmd = 'SELECT'
    );

  IF v_missing_select IS NOT NULL THEN
    RAISE EXCEPTION 'Tables publiques sans policy SELECT : %', v_missing_select;
  END IF;
END $$;

-- 2. Vérifier que les buckets Storage sont strictement privés
DO $$
DECLARE
  v_pub_cnt integer;
BEGIN
  SELECT COUNT(*) INTO v_pub_cnt
  FROM storage.buckets
  WHERE id IN ('org-assets', 'private-docs') AND public = true;

  IF v_pub_cnt > 0 THEN
    RAISE EXCEPTION 'Un bucket sensible est configuré en public=true';
  END IF;
END $$;

-- 3. Préparation de 2 utilisateurs et 2 organisations isolées
INSERT INTO auth.users (id, email)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'owner-a@avelonn.test'),
  ('22222222-2222-2222-2222-222222222222', 'owner-b@avelonn.test')
ON CONFLICT (id) DO NOTHING;

-- Simulation session User A
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

DO $$
DECLARE
  v_org_a uuid;
  v_org_b uuid;
  v_client_a uuid;
  v_client_b uuid;
  v_quote_a uuid;
  v_inv_a uuid;
  v_inv_row public.documents;
  v_credit_row public.documents;
  v_err text;
  v_cnt integer;
BEGIN
  -- Bootstrap Org A via RPC
  SET LOCAL ROLE authenticated;
  v_org_a := public.onboarding_create_org('Org Alpha SAS', 'FR', 'EUR', 'fr', 'Europe/Paris');
  UPDATE public.organizations SET siren = '912345678', vat_number = 'FR42912345678' WHERE id = v_org_a;

  -- Vérifier les 5 règles Recover créées automatiquement
  SELECT COUNT(*) INTO v_cnt FROM public.reminder_rules WHERE org_id = v_org_a;
  IF v_cnt <> 5 THEN
    RAISE EXCEPTION 'Attendu 5 règles Recover par défaut, obtenu %', v_cnt;
  END IF;

  -- Créer Client A
  INSERT INTO public.clients (org_id, client_type, display_name, email_primary, country_code, siren)
  VALUES (v_org_a, 'B2B', 'Client Alpha', 'alpha@test.fr', 'FR', '891234567')
  RETURNING id INTO v_client_a;

  -- Créer Devis A brouillon (doc_number NULL)
  INSERT INTO public.documents (org_id, client_id, doc_type, status, issue_date, currency, subtotal_cents, tax_total_cents, total_cents, reporting_total_cents)
  VALUES (v_org_a, v_client_a, 'QUOTE', 'DRAFT', CURRENT_DATE, 'EUR', 100000, 20000, 120000, 120000)
  RETURNING id INTO v_quote_a;

  INSERT INTO public.document_lines (document_id, org_id, line_type, description, quantity_milli, unit, unit_price_cents, tax_rate_bps, line_subtotal_cents, line_tax_cents, line_total_cents)
  VALUES (v_quote_a, v_org_a, 'SERVICES', 'Prestation conseil', 1000, 'forfait', 100000, 2000, 100000, 20000, 120000);

  -- Émettre le devis -> DV-YYYY-0001
  v_inv_row := public.issue_document(v_quote_a, 'TVA 20%', 'IBAN FR76...');
  IF v_inv_row.doc_number NOT LIKE 'DV-%-0001' OR v_inv_row.locked_at IS NULL THEN
    RAISE EXCEPTION 'Numérotation ou verrouillage devis invalide: %', v_inv_row.doc_number;
  END IF;

  -- Convertir le devis en facture brouillon
  v_inv_row := public.convert_quote_to_invoice(v_quote_a, false, 10000);
  v_inv_a := v_inv_row.id;
  IF v_inv_row.doc_number IS NOT NULL THEN
    RAISE EXCEPTION 'La facture convertie en brouillon ne doit pas encore avoir de numéro';
  END IF;

  -- Finaliser la facture -> FA-YYYY-0001
  v_inv_row := public.issue_document(v_inv_a, 'TVA 20% + Indemnité 40 €', 'IBAN FR76...');
  IF v_inv_row.doc_number NOT LIKE 'FA-%-0001' THEN
    RAISE EXCEPTION 'Numérotation facture invalide: %', v_inv_row.doc_number;
  END IF;

  -- Vérifier l'immuabilité comptable (modification total_cents bloquée)
  BEGIN
    UPDATE public.documents SET total_cents = 999999 WHERE id = v_inv_a;
    RAISE EXCEPTION 'IMMUABILITY_FAIL: total_cents aurait dû être bloqué';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_err = MESSAGE_TEXT;
    IF v_err NOT LIKE 'DOCUMENT_LOCKED%' THEN
      RAISE EXCEPTION 'Erreur inattendue sur update bloqué: %', v_err;
    END IF;
  END;

  -- Vérifier l'immuabilité des lignes
  BEGIN
    DELETE FROM public.document_lines WHERE document_id = v_inv_a;
    RAISE EXCEPTION 'IMMUABILITY_FAIL: suppression ligne aurait dû être bloquée';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_err = MESSAGE_TEXT;
    IF v_err NOT LIKE 'DOCUMENT_LOCKED%' THEN
      RAISE EXCEPTION 'Erreur inattendue sur ligne bloquée: %', v_err;
    END IF;
  END;

  -- Vérifier que record_payment (partiel puis total) passe malgré l'immuabilité
  v_inv_row := public.record_payment(v_inv_a, 60000, CURRENT_DATE, 'SEPA', 'REF-1', 'Acompte');
  IF v_inv_row.status <> 'PARTIALLY_PAID' OR v_inv_row.amount_paid_cents <> 60000 THEN
    RAISE EXCEPTION 'Paiement partiel incorrect: status=% paid=%', v_inv_row.status, v_inv_row.amount_paid_cents;
  END IF;

  v_inv_row := public.record_payment(v_inv_a, 60000, CURRENT_DATE, 'SEPA', 'REF-2', 'Solde');
  IF v_inv_row.status <> 'PAID' OR v_inv_row.balance_due_cents <> 0 THEN
    RAISE EXCEPTION 'Paiement total incorrect: status=% balance=%', v_inv_row.status, v_inv_row.balance_due_cents;
  END IF;

  -- Vérifier create_credit_note
  v_credit_row := public.create_credit_note(v_inv_a, 'Geste commercial', NULL);
  IF v_credit_row.doc_number NOT LIKE 'AV-%-0001' OR v_credit_row.parent_document_id <> v_inv_a THEN
    RAISE EXCEPTION 'Avoir invalide: %', v_credit_row.doc_number;
  END IF;

  SELECT status INTO v_err FROM public.documents WHERE id = v_inv_a;
  IF v_err <> 'CREDITED' THEN
    RAISE EXCEPTION 'La facture d''origine doit passer en CREDITED, obtenu %', v_err;
  END IF;

  -- Vérifier refresh_overdue_and_opportunities
  PERFORM public.refresh_overdue_and_opportunities(v_org_a);

  -- Passer en User B pour tester l'isolation RLS stricte
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
  SET LOCAL ROLE authenticated;

  v_org_b := public.onboarding_create_org('Org Beta LLC', 'US', 'USD', 'en', 'America/New_York');

  -- User B ne doit voir AUCUN document ni client de Org A
  SELECT COUNT(*) INTO v_cnt FROM public.documents WHERE org_id = v_org_a;
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FUITE RLS: User B voit % documents de Org A', v_cnt;
  END IF;

  SELECT COUNT(*) INTO v_cnt FROM public.clients WHERE org_id = v_org_a;
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'FUITE RLS: User B voit % clients de Org A', v_cnt;
  END IF;

  -- User B ne peut pas insérer un client dans Org A
  BEGIN
    INSERT INTO public.clients (org_id, display_name, email_primary)
    VALUES (v_org_a, 'Intrusion', 'evil@test.com');
    RAISE EXCEPTION 'FUITE RLS INSERT: User B a pu insérer dans Org A';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL; -- Comportement attendu
  END;

  -- User B voit uniquement son propre org
  SELECT COUNT(*) INTO v_cnt FROM public.organizations;
  IF v_cnt <> 1 THEN
    RAISE EXCEPTION 'Isolation organizations invalide pour User B: %', v_cnt;
  END IF;

  RESET ROLE;
  RAISE NOTICE 'ALL RLS AND INTEGRITY CHECKS PASSED';
END $$;

ROLLBACK;
