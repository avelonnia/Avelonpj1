-- Auto updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_orgs_updated BEFORE UPDATE ON public.organizations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_clients_updated BEFORE UPDATE ON public.clients FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_docs_updated BEFORE UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_expenses_updated BEFORE UPDATE ON public.expenses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_opps_updated BEFORE UPDATE ON public.commercial_opportunities FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Immuabilité sélective : bloque les colonnes fiscales/montants si locked_at IS NOT NULL,
-- tout en autorisant les mises à jour de suivi (paiements, lecture, relances, litige, notes internes)
CREATE OR REPLACE FUNCTION public.prevent_locked_document_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.locked_at IS NOT NULL THEN
      RAISE EXCEPTION 'DOCUMENT_LOCKED: un document émis ne peut pas être supprimé. Émettez un avoir.';
    END IF;
    RETURN OLD;
  END IF;

  IF OLD.locked_at IS NOT NULL THEN
    IF NEW.org_id IS DISTINCT FROM OLD.org_id
       OR NEW.client_id IS DISTINCT FROM OLD.client_id
       OR NEW.doc_type IS DISTINCT FROM OLD.doc_type
       OR NEW.doc_number IS DISTINCT FROM OLD.doc_number
       OR NEW.operation_nature IS DISTINCT FROM OLD.operation_nature
       OR NEW.issue_date IS DISTINCT FROM OLD.issue_date
       OR NEW.service_or_delivery_date IS DISTINCT FROM OLD.service_or_delivery_date
       OR NEW.currency IS DISTINCT FROM OLD.currency
       OR NEW.subtotal_cents IS DISTINCT FROM OLD.subtotal_cents
       OR NEW.discount_cents IS DISTINCT FROM OLD.discount_cents
       OR NEW.tax_total_cents IS DISTINCT FROM OLD.tax_total_cents
       OR NEW.total_cents IS DISTINCT FROM OLD.total_cents
       OR NEW.tax_regime IS DISTINCT FROM OLD.tax_regime
       OR NEW.vat_on_debits IS DISTINCT FROM OLD.vat_on_debits
       OR NEW.org_snapshot_json IS DISTINCT FROM OLD.org_snapshot_json
       OR NEW.client_snapshot_json IS DISTINCT FROM OLD.client_snapshot_json
       OR NEW.legal_footer_snapshot IS DISTINCT FROM OLD.legal_footer_snapshot
       OR NEW.public_notes IS DISTINCT FROM OLD.public_notes
       OR NEW.locked_at IS DISTINCT FROM OLD.locked_at
    THEN
      RAISE EXCEPTION 'DOCUMENT_LOCKED: les champs comptables et fiscaux d''un document émis sont immuables.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_docs_immutability
BEFORE UPDATE OR DELETE ON public.documents
FOR EACH ROW EXECUTE FUNCTION public.prevent_locked_document_mutation();

-- Immuabilité des lignes dès que le document parent est verrouillé
CREATE OR REPLACE FUNCTION public.prevent_locked_lines_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_locked timestamptz;
BEGIN
  SELECT locked_at INTO v_locked
  FROM public.documents
  WHERE id = COALESCE(NEW.document_id, OLD.document_id);

  IF v_locked IS NOT NULL THEN
    RAISE EXCEPTION 'DOCUMENT_LOCKED: impossible de modifier ou supprimer les lignes d''un document émis.';
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_doc_lines_immutability
BEFORE INSERT OR UPDATE OR DELETE ON public.document_lines
FOR EACH ROW EXECUTE FUNCTION public.prevent_locked_lines_mutation();

-- RPC 1 : Finalisation atomique (numérotation sans trou + snapshot + verrouillage)
CREATE OR REPLACE FUNCTION public.issue_document(
  p_document_id uuid,
  p_legal_footer text,
  p_payment_instructions text
)
RETURNS public.documents
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_doc public.documents;
  v_org public.organizations;
  v_client public.clients;
  v_prefix text;
  v_year integer;
  v_next integer;
  v_pad smallint;
  v_line_count integer;
  v_has_goods boolean;
  v_has_services boolean;
  v_nature text;
BEGIN
  SELECT * INTO v_doc FROM public.documents WHERE id = p_document_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF NOT public.has_org_role(v_doc.org_id, ARRAY['owner', 'admin', 'member']) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF v_doc.locked_at IS NOT NULL THEN
    RAISE EXCEPTION 'ALREADY_ISSUED';
  END IF;

  SELECT COUNT(*), bool_or(line_type = 'GOODS'), bool_or(line_type = 'SERVICES')
  INTO v_line_count, v_has_goods, v_has_services
  FROM public.document_lines WHERE document_id = p_document_id;

  IF v_line_count = 0 THEN RAISE EXCEPTION 'NO_LINES'; END IF;

  v_nature := CASE
    WHEN v_has_goods AND v_has_services THEN 'MIXED'
    WHEN v_has_goods THEN 'GOODS'
    ELSE 'SERVICES'
  END;

  SELECT * INTO v_org FROM public.organizations WHERE id = v_doc.org_id;
  SELECT * INTO v_client FROM public.clients WHERE id = v_doc.client_id;

  -- Contrôles conformité bloquants minimums (complétés par src/lib/billing/compliance.ts)
  IF v_org.country_code = 'FR' AND v_client.country_code = 'FR' AND v_client.client_type = 'B2B' AND coalesce(trim(v_client.siren), '') = '' THEN
    RAISE EXCEPTION 'COMPLIANCE_MISSING_CLIENT_SIREN';
  END IF;
  IF v_org.country_code = 'FR' AND v_client.country_code = 'EU' AND v_doc.tax_regime = 'REVERSE_CHARGE' AND coalesce(trim(v_client.vat_number), '') = '' THEN
    RAISE EXCEPTION 'COMPLIANCE_MISSING_CLIENT_VAT';
  END IF;

  v_year := EXTRACT(YEAR FROM v_doc.issue_date)::integer;
  v_prefix := CASE v_doc.doc_type
    WHEN 'QUOTE' THEN 'DV'
    WHEN 'INVOICE' THEN 'FA'
    WHEN 'DEPOSIT' THEN 'AC'
    WHEN 'CREDIT_NOTE' THEN 'AV'
  END;

  INSERT INTO public.document_sequences (org_id, doc_type, fiscal_year, prefix, next_number, padding)
  VALUES (v_doc.org_id, v_doc.doc_type, v_year, v_prefix, 1, 4)
  ON CONFLICT (org_id, doc_type, fiscal_year) DO NOTHING;

  SELECT prefix, next_number, padding INTO v_prefix, v_next, v_pad
  FROM public.document_sequences
  WHERE org_id = v_doc.org_id AND doc_type = v_doc.doc_type AND fiscal_year = v_year
  FOR UPDATE;

  UPDATE public.document_sequences
  SET next_number = next_number + 1
  WHERE org_id = v_doc.org_id AND doc_type = v_doc.doc_type AND fiscal_year = v_year;

  UPDATE public.documents
  SET
    doc_number = v_prefix || '-' || v_year::text || '-' || lpad(v_next::text, v_pad, '0'),
    operation_nature = v_nature,
    status = 'ISSUED',
    org_snapshot_json = to_jsonb(v_org) - 'updated_at',
    client_snapshot_json = to_jsonb(v_client) - 'internal_notes' - 'w9_storage_path' - 'updated_at',
    legal_footer_snapshot = p_legal_footer,
    payment_instructions_snapshot = p_payment_instructions,
    locked_at = now()
  WHERE id = p_document_id
  RETURNING * INTO v_doc;

  INSERT INTO public.audit_logs (org_id, actor_id, entity_type, entity_id, action, metadata)
  VALUES (v_doc.org_id, auth.uid(), 'document', v_doc.id, 'ISSUED', jsonb_build_object('doc_number', v_doc.doc_number, 'total_cents', v_doc.total_cents));

  RETURN v_doc;
END;
$$;

-- RPC 2 : Enregistrement de paiement + mise à jour statut + clôture opportunités
CREATE OR REPLACE FUNCTION public.record_payment(
  p_document_id uuid,
  p_amount_cents bigint,
  p_payment_date date,
  p_method text,
  p_reference text DEFAULT NULL,
  p_note text DEFAULT NULL
)
RETURNS public.documents
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_doc public.documents;
  v_paid_total bigint;
  v_rep_amount bigint;
BEGIN
  IF p_amount_cents <= 0 THEN RAISE EXCEPTION 'INVALID_AMOUNT'; END IF;

  SELECT * INTO v_doc FROM public.documents WHERE id = p_document_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF NOT public.has_org_role(v_doc.org_id, ARRAY['owner', 'admin', 'member']) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF v_doc.locked_at IS NULL OR v_doc.doc_type NOT IN ('INVOICE', 'DEPOSIT') THEN
    RAISE EXCEPTION 'INVALID_DOC_STATE';
  END IF;
  IF v_doc.status IN ('CREDITED', 'PAID') THEN
    RAISE EXCEPTION 'ALREADY_SETTLED';
  END IF;
  IF p_amount_cents > v_doc.balance_due_cents THEN
    RAISE EXCEPTION 'OVERPAYMENT_NOT_ALLOWED';
  END IF;

  v_rep_amount := ROUND((p_amount_cents::numeric * v_doc.fx_rate_micro::numeric) / 1000000.0)::bigint;

  INSERT INTO public.payments (org_id, document_id, amount_cents, currency, reporting_amount_cents, payment_date, method, reference, note, created_by)
  VALUES (v_doc.org_id, v_doc.id, p_amount_cents, v_doc.currency, v_rep_amount, p_payment_date, p_method, p_reference, p_note, auth.uid());

  SELECT COALESCE(SUM(amount_cents), 0) INTO v_paid_total
  FROM public.payments WHERE document_id = v_doc.id;

  UPDATE public.documents
  SET
    amount_paid_cents = v_paid_total,
    status = CASE WHEN v_paid_total >= v_doc.total_cents THEN 'PAID' ELSE 'PARTIALLY_PAID' END,
    paid_at = CASE WHEN v_paid_total >= v_doc.total_cents THEN now() ELSE paid_at END
  WHERE id = v_doc.id
  RETURNING * INTO v_doc;

  IF v_doc.status = 'PAID' THEN
    UPDATE public.commercial_opportunities
    SET status = 'WON', resolved_at = now()
    WHERE document_id = v_doc.id AND status IN ('OPEN', 'SNOOZED');
  END IF;

  INSERT INTO public.client_interactions (org_id, client_id, document_id, kind, summary, author_id)
  VALUES (v_doc.org_id, v_doc.client_id, v_doc.id, 'PAYMENT', 'Paiement enregistré (' || v_doc.doc_number || ')', auth.uid());

  INSERT INTO public.audit_logs (org_id, actor_id, entity_type, entity_id, action, metadata)
  VALUES (v_doc.org_id, auth.uid(), 'payment', v_doc.id, 'PAYMENT_RECORDED', jsonb_build_object('amount_cents', p_amount_cents, 'new_status', v_doc.status));

  RETURN v_doc;
END;
$$;

-- RPC 3 : Conversion devis -> facture brouillon ou acompte
CREATE OR REPLACE FUNCTION public.convert_quote_to_invoice(
  p_quote_id uuid,
  p_is_deposit boolean DEFAULT false,
  p_deposit_bps integer DEFAULT 10000
)
RETURNS public.documents
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_q public.documents;
  v_new public.documents;
  v_due date;
  v_terms integer;
  v_sub bigint;
  v_tax bigint;
  v_tot bigint;
  v_rep bigint;
BEGIN
  SELECT * INTO v_q FROM public.documents WHERE id = p_quote_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF NOT public.has_org_role(v_q.org_id, ARRAY['owner', 'admin', 'member']) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF v_q.doc_type <> 'QUOTE' THEN RAISE EXCEPTION 'NOT_A_QUOTE'; END IF;
  IF p_is_deposit AND (p_deposit_bps <= 0 OR p_deposit_bps >= 10000) THEN
    RAISE EXCEPTION 'INVALID_DEPOSIT_BPS';
  END IF;

  SELECT payment_terms_days INTO v_terms FROM public.clients WHERE id = v_q.client_id;
  v_due := CURRENT_DATE + COALESCE(v_terms, 30);

  IF p_is_deposit THEN
    v_sub := ROUND((v_q.subtotal_cents::numeric * p_deposit_bps) / 10000.0)::bigint;
    v_tax := ROUND((v_q.tax_total_cents::numeric * p_deposit_bps) / 10000.0)::bigint;
    v_tot := v_sub + v_tax;
  ELSE
    v_sub := v_q.subtotal_cents;
    v_tax := v_q.tax_total_cents;
    v_tot := v_q.total_cents;
  END IF;
  v_rep := ROUND((v_tot::numeric * v_q.fx_rate_micro::numeric) / 1000000.0)::bigint;

  INSERT INTO public.documents (
    org_id, client_id, parent_document_id, doc_type, operation_nature, status,
    locale, market_scope, po_number, issue_date, due_date, currency,
    subtotal_cents, discount_cents, tax_total_cents, total_cents,
    reporting_currency, fx_rate_micro, fx_source, fx_date, reporting_total_cents,
    tax_regime, vat_on_debits, shipping_address_json, public_notes, internal_notes, created_by
  )
  VALUES (
    v_q.org_id, v_q.client_id, v_q.id,
    CASE WHEN p_is_deposit THEN 'DEPOSIT' ELSE 'INVOICE' END,
    v_q.operation_nature, 'DRAFT', v_q.locale, v_q.market_scope, v_q.po_number,
    CURRENT_DATE, v_due, v_q.currency,
    v_sub, CASE WHEN p_is_deposit THEN 0 ELSE v_q.discount_cents END, v_tax, v_tot,
    v_q.reporting_currency, v_q.fx_rate_micro, v_q.fx_source, v_q.fx_date, v_rep,
    v_q.tax_regime, v_q.vat_on_debits, v_q.shipping_address_json, v_q.public_notes, v_q.internal_notes, auth.uid()
  )
  RETURNING * INTO v_new;

  IF p_is_deposit THEN
    INSERT INTO public.document_lines (document_id, org_id, sort_order, line_type, description, quantity_milli, unit, unit_price_cents, discount_bps, tax_rate_bps, line_subtotal_cents, line_tax_cents, line_total_cents)
    VALUES (v_new.id, v_q.org_id, 0, CASE WHEN v_q.operation_nature = 'GOODS' THEN 'GOODS' ELSE 'SERVICES' END,
            'Acompte ' || (p_deposit_bps / 100.0)::text || '% sur devis ' || COALESCE(v_q.doc_number, ''),
            1000, 'forfait', v_sub, 0,
            CASE WHEN v_sub > 0 THEN ROUND((v_tax::numeric * 10000.0) / v_sub)::integer ELSE 0 END,
            v_sub, v_tax, v_tot);
  ELSE
    INSERT INTO public.document_lines (document_id, org_id, catalog_item_id, sort_order, line_type, description, quantity_milli, unit, unit_price_cents, discount_bps, tax_rate_bps, line_subtotal_cents, line_tax_cents, line_total_cents)
    SELECT v_new.id, org_id, catalog_item_id, sort_order, line_type, description, quantity_milli, unit, unit_price_cents, discount_bps, tax_rate_bps, line_subtotal_cents, line_tax_cents, line_total_cents
    FROM public.document_lines WHERE document_id = v_q.id;

    UPDATE public.documents SET status = 'CONVERTED' WHERE id = v_q.id;
    UPDATE public.commercial_opportunities
    SET status = 'WON', resolved_at = now()
    WHERE document_id = v_q.id AND rule_code IN ('ACCEPTED_NOT_BILLED', 'QUOTE_STALLED', 'QUOTE_UNVIEWED', 'QUOTE_EXPIRED_OPEN')
      AND status IN ('OPEN', 'SNOOZED');
  END IF;

  INSERT INTO public.audit_logs (org_id, actor_id, entity_type, entity_id, action, metadata)
  VALUES (v_q.org_id, auth.uid(), 'document', v_new.id, 'CONVERTED_FROM_QUOTE', jsonb_build_object('quote_id', v_q.id, 'is_deposit', p_is_deposit));

  RETURN v_new;
END;
$$;

-- RPC 4 : Bootstrap transactionnel à l'inscription / onboarding (org + membre owner + 5 règles Recover)
CREATE OR REPLACE FUNCTION public.onboarding_create_org(
  p_legal_name text,
  p_country_code text,
  p_default_currency text,
  p_default_locale text,
  p_timezone text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_org_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;

  INSERT INTO public.organizations (legal_name, country_code, default_currency, reporting_currency, default_locale, reminder_timezone, default_tax_rate_bps, recovery_indemnity_enabled)
  VALUES (
    trim(p_legal_name), p_country_code, p_default_currency, p_default_currency, p_default_locale, p_timezone,
    CASE WHEN p_country_code = 'FR' THEN 2000 ELSE 0 END,
    (p_country_code = 'FR')
  )
  RETURNING id INTO v_org_id;

  INSERT INTO public.organization_members (org_id, user_id, role)
  VALUES (v_org_id, auth.uid(), 'owner');

  INSERT INTO public.reminder_rules (org_id, name, cycle_key, offset_days, tone, market_scope, subject_fr, body_fr, subject_en, body_en, cc_org_owner, create_followup_task, sort_order)
  VALUES
    (v_org_id, 'Rappel préventif J-3', 'AUTO_J-3', -3, 'FRIENDLY', 'ALL',
     'Rappel courtois : facture {{doc_number}} à échéance le {{due_date}}',
     'Bonjour {{client_name}}, votre facture {{doc_number}} d''un montant de {{balance_due}} arrive à échéance le {{due_date}}. Consulter : {{portal_url}}',
     'Friendly reminder: invoice {{doc_number}} due {{due_date}}',
     'Hello {{client_name}}, invoice {{doc_number}} for {{balance_due}} is due on {{due_date}}. View invoice: {{portal_url}}',
     false, false, 1),
    (v_org_id, 'Échéance du jour J0', 'AUTO_J0', 0, 'NEUTRAL', 'ALL',
     'Échéance ce jour : facture {{doc_number}}',
     'Bonjour {{client_name}}, la facture {{doc_number}} ({{balance_due}}) arrive à échéance aujourd''hui. {{payment_instructions}} Lien : {{portal_url}}',
     'Due today: invoice {{doc_number}}',
     'Hello {{client_name}}, invoice {{doc_number}} ({{balance_due}}) is due today. {{payment_instructions}} View: {{portal_url}}',
     false, false, 2),
    (v_org_id, 'Relance amiable J+7', 'AUTO_J+7', 7, 'FRIENDLY', 'ALL',
     'Relance amiable : facture {{doc_number}} (retard {{days_overdue}} j)',
     'Bonjour {{client_name}}, sauf erreur de notre part, le règlement de la facture {{doc_number}} ({{balance_due}}) reste en attente. Merci de nous tenir informés : {{portal_url}}',
     'Follow-up: invoice {{doc_number}} ({{days_overdue}} days overdue)',
     'Hello {{client_name}}, invoice {{doc_number}} ({{balance_due}}) appears unpaid. Please let us know if you need anything: {{portal_url}}',
     false, false, 3),
    (v_org_id, 'Relance ferme J+15', 'AUTO_J+15', 15, 'FIRM', 'ALL',
     'Second rappel : facture {{doc_number}} impayée ({{days_overdue}} j)',
     'Bonjour {{client_name}}, nous vous relançons concernant la facture {{doc_number}} ({{balance_due}}), échue depuis {{days_overdue}} jours. {{legal_late_notice}} Lien : {{portal_url}}',
     'Second notice: invoice {{doc_number}} overdue ({{days_overdue}} days)',
     'Hello {{client_name}}, invoice {{doc_number}} ({{balance_due}}) is now {{days_overdue}} days past due. Please arrange payment promptly: {{portal_url}}',
     false, false, 4),
    (v_org_id, 'Dernier rappel J+30', 'AUTO_J+30', 30, 'FINAL', 'ALL',
     'Dernier rappel avant suivi contentieux : facture {{doc_number}}',
     'Bonjour {{client_name}}, malgré nos précédents rappels, la facture {{doc_number}} ({{balance_due}}) demeure impayée ({{days_overdue}} j). {{legal_late_notice}} Lien : {{portal_url}}',
     'Final notice: invoice {{doc_number}}',
     'Hello {{client_name}}, despite prior notices, invoice {{doc_number}} ({{balance_due}}) remains unpaid ({{days_overdue}} days overdue). Please settle or contact us urgently: {{portal_url}}',
     true, true, 5);

  RETURN v_org_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.issue_document(uuid, text, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.record_payment(uuid, bigint, date, text, text, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.convert_quote_to_invoice(uuid, boolean, integer) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.onboarding_create_org(text, text, text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.issue_document(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_payment(uuid, bigint, date, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.convert_quote_to_invoice(uuid, boolean, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.onboarding_create_org(text, text, text, text, text) TO authenticated;
