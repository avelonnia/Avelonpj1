-- Migration 0004 : RPC create_credit_note & refresh_overdue_and_opportunities

-- RPC 5 : Émission atomique d'un avoir (intégral ou partiel) lié à une facture verrouillée
CREATE OR REPLACE FUNCTION public.create_credit_note(
  p_invoice_id uuid,
  p_reason text,
  p_lines jsonb DEFAULT NULL
)
RETURNS public.documents
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inv public.documents;
  v_credit public.documents;
  v_year integer;
  v_prefix text := 'AV';
  v_next integer;
  v_pad smallint;
  v_sub bigint := 0;
  v_tax bigint := 0;
  v_tot bigint := 0;
  v_rep bigint := 0;
  v_is_full boolean;
BEGIN
  IF coalesce(trim(p_reason), '') = '' THEN
    RAISE EXCEPTION 'CREDIT_REASON_REQUIRED';
  END IF;

  SELECT * INTO v_inv FROM public.documents WHERE id = p_invoice_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF NOT public.has_org_role(v_inv.org_id, ARRAY['owner', 'admin', 'member']) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF v_inv.locked_at IS NULL OR v_inv.doc_type NOT IN ('INVOICE', 'DEPOSIT') THEN
    RAISE EXCEPTION 'INVALID_DOC_STATE';
  END IF;
  IF v_inv.status = 'CREDITED' THEN
    RAISE EXCEPTION 'ALREADY_CREDITED';
  END IF;

  v_is_full := (p_lines IS NULL OR jsonb_array_length(p_lines) = 0);

  IF v_is_full THEN
    v_sub := v_inv.subtotal_cents;
    v_tax := v_inv.tax_total_cents;
    v_tot := v_inv.total_cents;
  ELSE
    SELECT
      COALESCE(SUM((elem->>'line_subtotal_cents')::bigint), 0),
      COALESCE(SUM((elem->>'line_tax_cents')::bigint), 0),
      COALESCE(SUM((elem->>'line_total_cents')::bigint), 0)
    INTO v_sub, v_tax, v_tot
    FROM jsonb_array_elements(p_lines) elem;

    IF v_tot <= 0 OR v_tot > v_inv.total_cents THEN
      RAISE EXCEPTION 'INVALID_CREDIT_LINES';
    END IF;
  END IF;

  v_rep := ROUND((v_tot::numeric * v_inv.fx_rate_micro::numeric) / 1000000.0)::bigint;
  v_year := EXTRACT(YEAR FROM CURRENT_DATE)::integer;

  INSERT INTO public.document_sequences (org_id, doc_type, fiscal_year, prefix, next_number, padding)
  VALUES (v_inv.org_id, 'CREDIT_NOTE', v_year, v_prefix, 1, 4)
  ON CONFLICT (org_id, doc_type, fiscal_year) DO NOTHING;

  SELECT prefix, next_number, padding INTO v_prefix, v_next, v_pad
  FROM public.document_sequences
  WHERE org_id = v_inv.org_id AND doc_type = 'CREDIT_NOTE' AND fiscal_year = v_year
  FOR UPDATE;

  UPDATE public.document_sequences
  SET next_number = next_number + 1
  WHERE org_id = v_inv.org_id AND doc_type = 'CREDIT_NOTE' AND fiscal_year = v_year;

  INSERT INTO public.documents (
    org_id, client_id, parent_document_id, doc_type, doc_number, operation_nature, status,
    locale, market_scope, po_number, issue_date, currency,
    subtotal_cents, discount_cents, tax_total_cents, total_cents,
    reporting_currency, fx_rate_micro, fx_source, fx_date, reporting_total_cents,
    tax_regime, vat_on_debits, org_snapshot_json, client_snapshot_json,
    legal_footer_snapshot, payment_instructions_snapshot, tax_breakdown_json,
    public_notes, credit_reason, locked_at, created_by
  )
  VALUES (
    v_inv.org_id, v_inv.client_id, v_inv.id, 'CREDIT_NOTE',
    NULL,
    v_inv.operation_nature, 'DRAFT', v_inv.locale, v_inv.market_scope, v_inv.po_number,
    CURRENT_DATE, v_inv.currency,
    v_sub, 0, v_tax, v_tot,
    v_inv.reporting_currency, v_inv.fx_rate_micro, v_inv.fx_source, v_inv.fx_date, v_rep,
    v_inv.tax_regime, v_inv.vat_on_debits, v_inv.org_snapshot_json, v_inv.client_snapshot_json,
    v_inv.legal_footer_snapshot, v_inv.payment_instructions_snapshot, v_inv.tax_breakdown_json,
    'Avoir sur document ' || v_inv.doc_number || ' : ' || trim(p_reason),
    trim(p_reason), NULL, auth.uid()
  )
  RETURNING * INTO v_credit;

  IF v_is_full THEN
    INSERT INTO public.document_lines (
      document_id, org_id, catalog_item_id, sort_order, line_type, description,
      quantity_milli, unit, unit_price_cents, discount_bps, tax_rate_bps,
      line_subtotal_cents, line_tax_cents, line_total_cents
    )
    SELECT
      v_credit.id, org_id, catalog_item_id, sort_order, line_type, description,
      quantity_milli, unit, unit_price_cents, discount_bps, tax_rate_bps,
      line_subtotal_cents, line_tax_cents, line_total_cents
    FROM public.document_lines
    WHERE document_id = v_inv.id;
  ELSE
    INSERT INTO public.document_lines (
      document_id, org_id, sort_order, line_type, description,
      quantity_milli, unit, unit_price_cents, discount_bps, tax_rate_bps,
      line_subtotal_cents, line_tax_cents, line_total_cents
    )
    SELECT
      v_credit.id,
      v_inv.org_id,
      ordinality - 1,
      COALESCE(elem->>'line_type', 'SERVICES'),
      elem->>'description',
      COALESCE((elem->>'quantity_milli')::bigint, 1000),
      COALESCE(elem->>'unit', 'unit'),
      COALESCE((elem->>'unit_price_cents')::bigint, (elem->>'line_subtotal_cents')::bigint),
      COALESCE((elem->>'discount_bps')::integer, 0),
      COALESCE((elem->>'tax_rate_bps')::integer, 0),
      (elem->>'line_subtotal_cents')::bigint,
      (elem->>'line_tax_cents')::bigint,
      (elem->>'line_total_cents')::bigint
    FROM jsonb_array_elements(p_lines) WITH ORDINALITY AS t(elem, ordinality);
  END IF;

  UPDATE public.documents
  SET
    doc_number = v_prefix || '-' || v_year::text || '-' || lpad(v_next::text, v_pad, '0'),
    status = 'ISSUED',
    locked_at = now()
  WHERE id = v_credit.id
  RETURNING * INTO v_credit;

  IF v_is_full OR v_tot >= v_inv.balance_due_cents THEN
    UPDATE public.documents
    SET status = 'CREDITED', credited_at = now(), reminders_paused = true
    WHERE id = v_inv.id;

    UPDATE public.commercial_opportunities
    SET status = 'WON', resolved_at = now()
    WHERE document_id = v_inv.id AND status IN ('OPEN', 'SNOOZED');
  END IF;

  INSERT INTO public.client_interactions (org_id, client_id, document_id, kind, summary, body, author_id)
  VALUES (v_inv.org_id, v_inv.client_id, v_credit.id, 'STATUS_CHANGE', 'Avoir émis (' || v_credit.doc_number || ')', trim(p_reason), auth.uid());

  INSERT INTO public.audit_logs (org_id, actor_id, entity_type, entity_id, action, metadata)
  VALUES (v_inv.org_id, auth.uid(), 'document', v_credit.id, 'CREDIT_NOTE_ISSUED', jsonb_build_object('parent_invoice_id', v_inv.id, 'doc_number', v_credit.doc_number, 'total_cents', v_tot));

  RETURN v_credit;
END;
$$;

-- RPC 6 : Rafraîchissement quotidien des retards, scores payeur & radar d'opportunités
CREATE OR REPLACE FUNCTION public.refresh_overdue_and_opportunities(
  p_org_id uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_org public.organizations;
  v_today date;
  v_cycle_month text;
  v_count integer := 0;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' AND NOT public.is_org_member(p_org_id) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  SELECT * INTO v_org FROM public.organizations WHERE id = p_org_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;

  v_today := (now() AT TIME ZONE v_org.reminder_timezone)::date;
  v_cycle_month := to_char(v_today, 'YYYY-MM');

  -- 1. Passage automatique en OVERDUE dans le fuseau horaire de l'org
  UPDATE public.documents
  SET status = 'OVERDUE'
  WHERE org_id = p_org_id
    AND doc_type IN ('INVOICE', 'DEPOSIT')
    AND locked_at IS NOT NULL
    AND status IN ('ISSUED', 'SENT', 'VIEWED', 'PARTIALLY_PAID')
    AND due_date IS NOT NULL
    AND due_date < v_today
    AND balance_due_cents > 0;

  -- 2. Passage des devis expirés
  UPDATE public.documents
  SET status = 'EXPIRED'
  WHERE org_id = p_org_id
    AND doc_type = 'QUOTE'
    AND status IN ('ISSUED', 'SENT', 'VIEWED')
    AND quote_valid_until IS NOT NULL
    AND quote_valid_until < v_today;

  -- 3. Recalcul des scores payeur clients (fenêtre 6 mois)
  UPDATE public.clients c
  SET
    avg_days_to_pay = stats.avg_days,
    payment_score_label = CASE
      WHEN stats.settled_cnt = 0 AND stats.overdue_cnt = 0 THEN 'NEW'
      WHEN stats.overdue_cnt >= 2 OR stats.max_overdue_days > 30 THEN 'LATE_PRONE'
      WHEN (stats.avg_days IS NOT NULL AND stats.avg_days > c.payment_terms_days + 5)
           OR stats.late_settled_cnt > 0
           OR stats.max_overdue_days > 7 THEN 'WATCH'
      ELSE 'RELIABLE'
    END
  FROM (
    SELECT
      c2.id AS client_id,
      COUNT(*) FILTER (WHERE d.status = 'PAID' AND d.paid_at IS NOT NULL)::integer AS settled_cnt,
      COUNT(*) FILTER (WHERE d.status = 'OVERDUE')::integer AS overdue_cnt,
      COALESCE(MAX(v_today - d.due_date) FILTER (WHERE d.status = 'OVERDUE'), 0)::integer AS max_overdue_days,
      ROUND(AVG((d.paid_at AT TIME ZONE v_org.reminder_timezone)::date - d.issue_date) FILTER (WHERE d.status = 'PAID' AND d.paid_at IS NOT NULL))::integer AS avg_days,
      COUNT(*) FILTER (WHERE d.status = 'PAID' AND d.paid_at IS NOT NULL AND d.due_date IS NOT NULL AND ((d.paid_at AT TIME ZONE v_org.reminder_timezone)::date - d.due_date) > 7)::integer AS late_settled_cnt
    FROM public.clients c2
    LEFT JOIN public.documents d
      ON d.client_id = c2.id
     AND d.doc_type IN ('INVOICE', 'DEPOSIT')
     AND d.status NOT IN ('DRAFT', 'CREDITED')
     AND d.issue_date >= (v_today - 180)
    WHERE c2.org_id = p_org_id
    GROUP BY c2.id
  ) stats
  WHERE c.id = stats.client_id;

  -- 4a. Règle EMAIL_BOUNCED
  INSERT INTO public.commercial_opportunities (
    org_id, client_id, document_id, rule_code, source_entity_id, cycle_month,
    priority, reason_code, reason_params, potential_value_cents, currency, reporting_value_cents
  )
  SELECT DISTINCT ON (c.id)
    p_org_id, c.id, rl.document_id, 'EMAIL_BOUNCED', c.id, v_cycle_month,
    'HIGH', 'EMAIL_BOUNCED', jsonb_build_object('email', c.email_primary),
    COALESCE(d.balance_due_cents, 0), COALESCE(d.currency, c.default_currency),
    COALESCE(ROUND((d.balance_due_cents::numeric * d.fx_rate_micro::numeric) / 1000000.0)::bigint, 0)
  FROM public.clients c
  LEFT JOIN public.documents d ON d.client_id = c.id
  JOIN public.reminder_logs rl ON rl.document_id = d.id OR rl.recipient_email = c.email_primary
  WHERE c.org_id = p_org_id AND c.email_bounced = true
  ORDER BY c.id, rl.created_at DESC
  ON CONFLICT (org_id, rule_code, source_entity_id, cycle_month) DO NOTHING;

  -- 4b. Règle ACCEPTED_NOT_BILLED (> 48h sans facture/acompte enfant)
  INSERT INTO public.commercial_opportunities (
    org_id, client_id, document_id, rule_code, source_entity_id, cycle_month,
    priority, reason_code, reason_params, potential_value_cents, currency, reporting_value_cents
  )
  SELECT
    p_org_id, q.client_id, q.id, 'ACCEPTED_NOT_BILLED', q.id, v_cycle_month,
    'HIGH', 'ACCEPTED_NOT_BILLED', jsonb_build_object('doc_number', q.doc_number),
    q.total_cents, q.currency, q.reporting_total_cents
  FROM public.documents q
  WHERE q.org_id = p_org_id
    AND q.doc_type = 'QUOTE'
    AND q.status = 'ACCEPTED'
    AND q.accepted_at IS NOT NULL
    AND q.accepted_at < (now() - interval '48 hours')
    AND NOT EXISTS (
      SELECT 1 FROM public.documents child
      WHERE child.parent_document_id = q.id AND child.doc_type IN ('INVOICE', 'DEPOSIT')
    )
  ON CONFLICT (org_id, rule_code, source_entity_id, cycle_month) DO NOTHING;

  -- 4c. Règle QUOTE_STALLED (VIEWED >= 2x sans réponse > 7 j)
  INSERT INTO public.commercial_opportunities (
    org_id, client_id, document_id, rule_code, source_entity_id, cycle_month,
    priority, reason_code, reason_params, potential_value_cents, currency, reporting_value_cents
  )
  SELECT
    p_org_id, q.client_id, q.id, 'QUOTE_STALLED', q.id, v_cycle_month,
    'HIGH', 'QUOTE_STALLED', jsonb_build_object('view_count', q.view_count),
    q.total_cents, q.currency, q.reporting_total_cents
  FROM public.documents q
  WHERE q.org_id = p_org_id
    AND q.doc_type = 'QUOTE'
    AND q.status = 'VIEWED'
    AND q.view_count >= 2
    AND q.viewed_at IS NOT NULL
    AND q.viewed_at < (now() - interval '7 days')
  ON CONFLICT (org_id, rule_code, source_entity_id, cycle_month) DO NOTHING;

  -- 4d. Règle QUOTE_UNVIEWED (SENT > 4 j sans ouverture)
  INSERT INTO public.commercial_opportunities (
    org_id, client_id, document_id, rule_code, source_entity_id, cycle_month,
    priority, reason_code, reason_params, potential_value_cents, currency, reporting_value_cents
  )
  SELECT
    p_org_id, q.client_id, q.id, 'QUOTE_UNVIEWED', q.id, v_cycle_month,
    'MEDIUM', 'QUOTE_UNVIEWED', jsonb_build_object('doc_number', q.doc_number),
    q.total_cents, q.currency, q.reporting_total_cents
  FROM public.documents q
  WHERE q.org_id = p_org_id
    AND q.doc_type = 'QUOTE'
    AND q.status = 'SENT'
    AND q.viewed_at IS NULL
    AND q.sent_at IS NOT NULL
    AND q.sent_at < (now() - interval '4 days')
  ON CONFLICT (org_id, rule_code, source_entity_id, cycle_month) DO NOTHING;

  -- 4e. Règle DRAFT_ABANDONED (brouillon > 7 j)
  INSERT INTO public.commercial_opportunities (
    org_id, client_id, document_id, rule_code, source_entity_id, cycle_month,
    priority, reason_code, reason_params, potential_value_cents, currency, reporting_value_cents
  )
  SELECT
    p_org_id, d.client_id, d.id, 'DRAFT_ABANDONED', d.id, v_cycle_month,
    'LOW', 'DRAFT_ABANDONED', jsonb_build_object('issue_date', d.issue_date),
    d.total_cents, d.currency, d.reporting_total_cents
  FROM public.documents d
  WHERE d.org_id = p_org_id
    AND d.status = 'DRAFT'
    AND d.created_at < (now() - interval '7 days')
  ON CONFLICT (org_id, rule_code, source_entity_id, cycle_month) DO NOTHING;

  -- 4f. Règle CLIENT_DORMANT (>= 2 factures payées, 0 doc depuis > 90 j)
  INSERT INTO public.commercial_opportunities (
    org_id, client_id, document_id, rule_code, source_entity_id, cycle_month,
    priority, reason_code, reason_params, potential_value_cents, currency, reporting_value_cents
  )
  SELECT
    p_org_id, c.id, NULL, 'CLIENT_DORMANT', c.id, v_cycle_month,
    'LOW', 'CLIENT_DORMANT', jsonb_build_object('client_name', c.display_name),
    0, c.default_currency, 0
  FROM public.clients c
  WHERE c.org_id = p_org_id
    AND c.archived_at IS NULL
    AND (SELECT COUNT(*) FROM public.documents d WHERE d.client_id = c.id AND d.status = 'PAID') >= 2
    AND NOT EXISTS (
      SELECT 1 FROM public.documents d2
      WHERE d2.client_id = c.id AND d2.issue_date >= (v_today - 90)
    )
  ON CONFLICT (org_id, rule_code, source_entity_id, cycle_month) DO NOTHING;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_credit_note(uuid, text, jsonb) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.refresh_overdue_and_opportunities(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_credit_note(uuid, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_overdue_and_opportunities(uuid) TO authenticated;
