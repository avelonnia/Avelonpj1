-- Extensions requises
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Organisations
CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name text NOT NULL,
  trade_name text,
  country_code text NOT NULL CHECK (country_code IN ('FR', 'EU', 'US')),
  subdivision_country_iso text, -- ex: 'FR', 'DE', 'US'
  default_currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(default_currency) = 3),
  reporting_currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(reporting_currency) = 3),
  default_locale text NOT NULL DEFAULT 'fr' CHECK (default_locale IN ('fr', 'en')),
  legal_form text,
  share_capital_cents bigint CHECK (share_capital_cents IS NULL OR share_capital_cents >= 0),
  rcs_city text,
  siren text,
  siret text,
  vat_number text,
  ein text,
  billing_address_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  tax_regime_default text NOT NULL DEFAULT 'STANDARD'
    CHECK (tax_regime_default IN ('STANDARD', 'EXEMPT_293B', 'REVERSE_CHARGE', 'EXPORT', 'US_SALES_TAX')),
  vat_on_debits boolean NOT NULL DEFAULT false,
  default_tax_rate_bps integer NOT NULL DEFAULT 2000 CHECK (default_tax_rate_bps BETWEEN 0 AND 10000),
  late_penalty_rate_bps integer NOT NULL DEFAULT 1000 CHECK (late_penalty_rate_bps BETWEEN 0 AND 10000),
  recovery_indemnity_enabled boolean NOT NULL DEFAULT true,
  early_payment_discount_note text,
  bank_details_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  payment_link_url text,
  logo_storage_path text,
  reply_to_email text,
  reminder_timezone text NOT NULL DEFAULT 'Europe/Paris',
  reminder_send_hour smallint NOT NULL DEFAULT 9 CHECK (reminder_send_hour BETWEEN 0 AND 23),
  reminder_weekdays_only boolean NOT NULL DEFAULT true,
  reminders_global_enabled boolean NOT NULL DEFAULT true,
  onboarding_completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Membres d'organisation (multi-utilisateurs)
CREATE TABLE public.organization_members (
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'member', 'accountant')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, user_id)
);

CREATE INDEX idx_org_members_user ON public.organization_members(user_id);

-- 3. Clients (CRM léger + notation payeur)
CREATE TABLE public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  client_type text NOT NULL DEFAULT 'B2B' CHECK (client_type IN ('B2B', 'B2C')),
  display_name text NOT NULL,
  legal_name text,
  contact_name text,
  email_primary text NOT NULL,
  email_cc text[] NOT NULL DEFAULT '{}',
  email_bounced boolean NOT NULL DEFAULT false,
  phone text,
  country_code text NOT NULL DEFAULT 'FR' CHECK (country_code IN ('FR', 'EU', 'US')),
  country_iso text NOT NULL DEFAULT 'FR',
  billing_address_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  shipping_address_json jsonb,
  siren text,
  vat_number text,
  tax_id text,
  w9_storage_path text,
  default_currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(default_currency) = 3),
  locale text NOT NULL DEFAULT 'fr' CHECK (locale IN ('fr', 'en')),
  default_tax_regime text CHECK (default_tax_regime IN ('STANDARD', 'EXEMPT_293B', 'REVERSE_CHARGE', 'EXPORT', 'US_SALES_TAX')),
  default_tax_rate_bps integer CHECK (default_tax_rate_bps IS NULL OR default_tax_rate_bps BETWEEN 0 AND 10000),
  payment_terms_days integer NOT NULL DEFAULT 30 CHECK (payment_terms_days BETWEEN 0 AND 365),
  reminders_enabled boolean NOT NULL DEFAULT true,
  tags text[] NOT NULL DEFAULT '{}',
  internal_notes text,
  payment_score_label text NOT NULL DEFAULT 'NEW'
    CHECK (payment_score_label IN ('NEW', 'RELIABLE', 'WATCH', 'LATE_PRONE')),
  avg_days_to_pay integer,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_clients_org ON public.clients(org_id) WHERE archived_at IS NULL;
CREATE INDEX idx_clients_org_name ON public.clients(org_id, lower(display_name));

-- 4. Catalogue produits / services
CREATE TABLE public.catalog_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  sku text,
  name text NOT NULL,
  description text,
  item_type text NOT NULL CHECK (item_type IN ('GOODS', 'SERVICES')),
  unit text NOT NULL DEFAULT 'unit',
  unit_price_cents bigint NOT NULL CHECK (unit_price_cents >= 0),
  currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(currency) = 3),
  default_tax_rate_bps integer NOT NULL DEFAULT 2000 CHECK (default_tax_rate_bps BETWEEN 0 AND 10000),
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_catalog_org ON public.catalog_items(org_id) WHERE archived_at IS NULL;

-- 5. Séquences continues atomiques (zéro trou)
CREATE TABLE public.document_sequences (
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  doc_type text NOT NULL CHECK (doc_type IN ('QUOTE', 'INVOICE', 'DEPOSIT', 'CREDIT_NOTE')),
  fiscal_year integer NOT NULL CHECK (fiscal_year BETWEEN 2000 AND 2100),
  prefix text NOT NULL,
  next_number integer NOT NULL DEFAULT 1 CHECK (next_number >= 1),
  padding smallint NOT NULL DEFAULT 4 CHECK (padding BETWEEN 3 AND 8),
  PRIMARY KEY (org_id, doc_type, fiscal_year)
);

-- 6. Documents unifiés (Devis, Factures, Acomptes, Avoirs)
CREATE TABLE public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  parent_document_id uuid REFERENCES public.documents(id) ON DELETE RESTRICT,
  doc_type text NOT NULL CHECK (doc_type IN ('QUOTE', 'INVOICE', 'DEPOSIT', 'CREDIT_NOTE')),
  doc_number text, -- NULL tant que brouillon (garantit zéro trou)
  operation_nature text NOT NULL DEFAULT 'SERVICES' CHECK (operation_nature IN ('GOODS', 'SERVICES', 'MIXED')),
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN (
    'DRAFT', 'ISSUED', 'SENT', 'VIEWED',
    'ACCEPTED', 'DECLINED', 'EXPIRED', 'CONVERTED',
    'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'DISPUTED', 'CREDITED'
  )),
  locale text NOT NULL DEFAULT 'fr' CHECK (locale IN ('fr', 'en')),
  market_scope text NOT NULL DEFAULT 'FR' CHECK (market_scope IN ('FR', 'EU', 'US')),
  po_number text,

  -- Dates métier en DATE pur (anti bug J-1 timezone)
  issue_date date NOT NULL DEFAULT CURRENT_DATE,
  service_or_delivery_date date,
  due_date date,
  quote_valid_until date,

  -- Montants natifs en entiers (centimes)
  currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(currency) = 3),
  subtotal_cents bigint NOT NULL DEFAULT 0 CHECK (subtotal_cents >= 0),
  discount_cents bigint NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  tax_total_cents bigint NOT NULL DEFAULT 0 CHECK (tax_total_cents >= 0),
  total_cents bigint NOT NULL DEFAULT 0 CHECK (total_cents >= 0),
  amount_paid_cents bigint NOT NULL DEFAULT 0 CHECK (amount_paid_cents >= 0),
  balance_due_cents bigint GENERATED ALWAYS AS (GREATEST(0, total_cents - amount_paid_cents)) STORED,

  -- Instantané taux de change pour consolidation Avelonn Pilot
  reporting_currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(reporting_currency) = 3),
  fx_rate_micro bigint NOT NULL DEFAULT 1000000 CHECK (fx_rate_micro > 0), -- 1.000000 = 1000000
  fx_source text NOT NULL DEFAULT 'IDENTITY',
  fx_date date,
  reporting_total_cents bigint NOT NULL DEFAULT 0 CHECK (reporting_total_cents >= 0),

  -- Régime fiscal & snapshots figés à l'émission
  tax_regime text NOT NULL DEFAULT 'STANDARD'
    CHECK (tax_regime IN ('STANDARD', 'EXEMPT_293B', 'REVERSE_CHARGE', 'EXPORT', 'US_SALES_TAX')),
  vat_on_debits boolean NOT NULL DEFAULT false,
  org_snapshot_json jsonb,
  client_snapshot_json jsonb,
  shipping_address_json jsonb,
  legal_footer_snapshot text,
  payment_instructions_snapshot text,
  tax_breakdown_json jsonb NOT NULL DEFAULT '[]'::jsonb,

  -- Séparation stricte notes visibles PDF vs privées
  public_notes text,
  internal_notes text,
  credit_reason text,
  dispute_reason text,

  -- Suivi cycle de vie & verrouillage
  locked_at timestamptz,
  sent_at timestamptz,
  viewed_at timestamptz,
  view_count integer NOT NULL DEFAULT 0,
  accepted_at timestamptz,
  declined_at timestamptz,
  paid_at timestamptz,
  credited_at timestamptz,
  reminders_paused boolean NOT NULL DEFAULT false,

  -- Portail public sécurisé (hash SHA-256 uniquement)
  public_token_hash text UNIQUE,
  public_token_expires_at timestamptz,
  pdf_storage_path text,

  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT uq_org_doc_number UNIQUE (org_id, doc_number),
  CONSTRAINT chk_locked_has_number CHECK (locked_at IS NULL OR doc_number IS NOT NULL),
  CONSTRAINT chk_paid_lte_total CHECK (amount_paid_cents <= total_cents)
);

CREATE INDEX idx_documents_org_created ON public.documents(org_id, created_at DESC);
CREATE INDEX idx_documents_org_type_status ON public.documents(org_id, doc_type, status);
CREATE INDEX idx_documents_client ON public.documents(org_id, client_id, issue_date DESC);
CREATE INDEX idx_documents_due_open ON public.documents(org_id, due_date)
  WHERE doc_type IN ('INVOICE', 'DEPOSIT') AND status IN ('SENT', 'VIEWED', 'PARTIALLY_PAID', 'OVERDUE');

-- 7. Lignes de document
CREATE TABLE public.document_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  catalog_item_id uuid REFERENCES public.catalog_items(id) ON DELETE SET NULL,
  sort_order integer NOT NULL DEFAULT 0,
  line_type text NOT NULL DEFAULT 'SERVICES' CHECK (line_type IN ('GOODS', 'SERVICES')),
  description text NOT NULL,
  quantity_milli bigint NOT NULL CHECK (quantity_milli > 0), -- 1,5 -> 1500
  unit text NOT NULL DEFAULT 'unit',
  unit_price_cents bigint NOT NULL CHECK (unit_price_cents >= 0),
  discount_bps integer NOT NULL DEFAULT 0 CHECK (discount_bps BETWEEN 0 AND 10000),
  tax_rate_bps integer NOT NULL DEFAULT 0 CHECK (tax_rate_bps BETWEEN 0 AND 10000),
  line_subtotal_cents bigint NOT NULL CHECK (line_subtotal_cents >= 0),
  line_tax_cents bigint NOT NULL CHECK (line_tax_cents >= 0),
  line_total_cents bigint NOT NULL CHECK (line_total_cents >= 0)
);

CREATE INDEX idx_doc_lines_document ON public.document_lines(document_id, sort_order);

-- 8. Paiements
CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  document_id uuid NOT NULL REFERENCES public.documents(id) ON DELETE RESTRICT,
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  currency text NOT NULL CHECK (char_length(currency) = 3),
  reporting_amount_cents bigint NOT NULL CHECK (reporting_amount_cents >= 0),
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  method text NOT NULL CHECK (method IN ('BANK_TRANSFER', 'SEPA', 'ACH', 'WIRE', 'CARD', 'STRIPE', 'CHECK', 'CASH', 'OTHER')),
  reference text,
  note text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_payments_org_date ON public.payments(org_id, payment_date DESC);
CREATE INDEX idx_payments_document ON public.payments(document_id);

-- 9. Dépenses légères (alimente Cash Flow & Résultat estimé Pilot)
CREATE TABLE public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  vendor_name text NOT NULL,
  category text NOT NULL CHECK (category IN ('SOFTWARE', 'SUBCONTRACTING', 'MARKETING', 'PAYROLL', 'TAXES', 'OFFICE', 'OTHER')),
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  tax_cents bigint NOT NULL DEFAULT 0 CHECK (tax_cents >= 0),
  currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(currency) = 3),
  fx_rate_micro bigint NOT NULL DEFAULT 1000000 CHECK (fx_rate_micro > 0),
  reporting_amount_cents bigint NOT NULL CHECK (reporting_amount_cents > 0),
  status text NOT NULL DEFAULT 'PAID' CHECK (status IN ('PAID', 'SCHEDULED')),
  receipt_storage_path text,
  notes text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_expenses_org_date ON public.expenses(org_id, expense_date DESC);

-- 10. Timeline client / interactions
CREATE TABLE public.client_interactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN (
    'NOTE', 'CALL', 'MEETING', 'EMAIL_SENT', 'REMINDER_SENT',
    'STATUS_CHANGE', 'PAYMENT', 'DISPUTE', 'FOLLOWUP_TASK'
  )),
  summary text NOT NULL,
  body text,
  follow_up_due_at timestamptz,
  is_resolved boolean NOT NULL DEFAULT false,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_interactions_client ON public.client_interactions(org_id, client_id, created_at DESC);

-- 11. Scénarios de relance (Avelonn Recover)
CREATE TABLE public.reminder_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  cycle_key text NOT NULL, -- ex: 'AUTO_J-3', 'AUTO_J0', 'AUTO_J+7', 'AUTO_J+15', 'AUTO_J+30'
  offset_days integer NOT NULL CHECK (offset_days BETWEEN -60 AND 180),
  tone text NOT NULL CHECK (tone IN ('FRIENDLY', 'NEUTRAL', 'FIRM', 'FINAL')),
  market_scope text NOT NULL DEFAULT 'ALL' CHECK (market_scope IN ('ALL', 'FR', 'EU', 'US')),
  subject_fr text NOT NULL,
  body_fr text NOT NULL,
  subject_en text NOT NULL,
  body_en text NOT NULL,
  cc_org_owner boolean NOT NULL DEFAULT false,
  create_followup_task boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_org_rule_cycle UNIQUE (org_id, cycle_key, market_scope)
);

-- 12. Journaux d'envoi & délivrabilité Resend (idempotence stricte)
CREATE TABLE public.reminder_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  document_id uuid NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  rule_id uuid REFERENCES public.reminder_rules(id) ON DELETE SET NULL,
  cycle_key text NOT NULL, -- ex: 'AUTO_J+7' ou 'MANUAL_2026-12-19T14:20Z'
  trigger_type text NOT NULL CHECK (trigger_type IN ('AUTO', 'MANUAL', 'INITIAL_SEND')),
  recipient_email text NOT NULL,
  cc_emails text[] NOT NULL DEFAULT '{}',
  subject_rendered text NOT NULL,
  resend_message_id text UNIQUE,
  status text NOT NULL DEFAULT 'QUEUED' CHECK (status IN ('QUEUED', 'SENT', 'DELIVERED', 'OPENED', 'BOUNCED', 'COMPLAINED', 'FAILED', 'SKIPPED')),
  skip_reason text,
  error_message text,
  sent_at timestamptz,
  delivered_at timestamptz,
  opened_at timestamptz,
  bounced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_document_cycle UNIQUE (document_id, cycle_key)
);

CREATE INDEX idx_reminder_logs_org ON public.reminder_logs(org_id, created_at DESC);

-- 13. Opportunités commerciales oubliées (Avelonn Recover)
CREATE TABLE public.commercial_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  rule_code text NOT NULL CHECK (rule_code IN (
    'QUOTE_UNVIEWED', 'QUOTE_STALLED', 'QUOTE_EXPIRED_OPEN',
    'ACCEPTED_NOT_BILLED', 'CLIENT_DORMANT', 'DRAFT_ABANDONED', 'EMAIL_BOUNCED'
  )),
  source_entity_id uuid NOT NULL,
  cycle_month text NOT NULL, -- ex: '2026-12'
  priority text NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
  reason_code text NOT NULL,
  reason_params jsonb NOT NULL DEFAULT '{}'::jsonb,
  potential_value_cents bigint NOT NULL DEFAULT 0 CHECK (potential_value_cents >= 0),
  currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(currency) = 3),
  reporting_value_cents bigint NOT NULL DEFAULT 0 CHECK (reporting_value_cents >= 0),
  status text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'SNOOZED', 'WON', 'DISMISSED')),
  snoozed_until date,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_opportunity_dedup UNIQUE (org_id, rule_code, source_entity_id, cycle_month)
);

CREATE INDEX idx_opps_org_open ON public.commercial_opportunities(org_id, priority, reporting_value_cents DESC)
  WHERE status = 'OPEN';

-- 14. Demandes d'accompagnement Agence Avelonn
CREATE TABLE public.agency_service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  service_type text NOT NULL CHECK (service_type IN ('EINVOICING_AUDIT', 'SOFTWARE_SETUP', 'REMOTE_TRAINING', 'CUSTOM_AUTOMATION')),
  market_scope text NOT NULL CHECK (market_scope IN ('FR', 'EU', 'US', 'MULTI')),
  preferred_locale text NOT NULL DEFAULT 'fr' CHECK (preferred_locale IN ('fr', 'en')),
  notes text,
  status text NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'SCHEDULED', 'DONE', 'CANCELLED')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 15. Journal d'audit append-only
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  action text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_org_created ON public.audit_logs(org_id, created_at DESC);
