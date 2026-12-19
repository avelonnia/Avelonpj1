-- Helpers SECURITY DEFINER sécurisés (évitent la récursion RLS sur organization_members)
CREATE OR REPLACE FUNCTION public.is_org_member(p_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.organization_members m
    WHERE m.org_id = p_org_id
      AND m.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.has_org_role(p_org_id uuid, p_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.organization_members m
    WHERE m.org_id = p_org_id
      AND m.user_id = auth.uid()
      AND m.role = ANY(p_roles)
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_org_member(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.has_org_role(uuid, text[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_org_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_org_role(uuid, text[]) TO authenticated;

-- Activation RLS sur TOUTES les tables (zéro oubli)
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminder_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminder_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commercial_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agency_service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- organizations (création gérée via RPC onboarding_create_org ou service_role)
CREATE POLICY org_select ON public.organizations FOR SELECT TO authenticated
  USING (public.is_org_member(id));
CREATE POLICY org_update ON public.organizations FOR UPDATE TO authenticated
  USING (public.has_org_role(id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_org_role(id, ARRAY['owner', 'admin']));

-- organization_members
CREATE POLICY members_select ON public.organization_members FOR SELECT TO authenticated
  USING (public.is_org_member(org_id));
CREATE POLICY members_insert ON public.organization_members FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(org_id, ARRAY['owner', 'admin']));
CREATE POLICY members_update ON public.organization_members FOR UPDATE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner']))
  WITH CHECK (public.has_org_role(org_id, ARRAY['owner']));
CREATE POLICY members_delete ON public.organization_members FOR DELETE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin']));

-- Macro-pattern explicite sur les tables métier multi-tenant
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'clients', 'catalog_items', 'documents', 'document_lines',
    'payments', 'expenses', 'client_interactions', 'reminder_rules',
    'commercial_opportunities'
  ]
  LOOP
    EXECUTE format('CREATE POLICY %I_select ON public.%I FOR SELECT TO authenticated USING (public.is_org_member(org_id));', t, t);
    EXECUTE format('CREATE POLICY %I_insert ON public.%I FOR INSERT TO authenticated WITH CHECK (public.has_org_role(org_id, ARRAY[''owner'',''admin'',''member'']));', t, t);
    EXECUTE format('CREATE POLICY %I_update ON public.%I FOR UPDATE TO authenticated USING (public.has_org_role(org_id, ARRAY[''owner'',''admin'',''member''])) WITH CHECK (public.has_org_role(org_id, ARRAY[''owner'',''admin'',''member'']));', t, t);
  END LOOP;
END $$;

-- Deletes contrôlés (les factures verrouillées sont de toute façon bloquées par trigger)
CREATE POLICY clients_delete ON public.clients FOR DELETE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin']));
CREATE POLICY catalog_delete ON public.catalog_items FOR DELETE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin']));
CREATE POLICY documents_delete ON public.documents FOR DELETE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin', 'member']) AND locked_at IS NULL);
CREATE POLICY doc_lines_delete ON public.document_lines FOR DELETE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin', 'member']));
CREATE POLICY expenses_delete ON public.expenses FOR DELETE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin']));
CREATE POLICY reminder_rules_delete ON public.reminder_rules FOR DELETE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin']));

-- Tables en lecture seule / append-only côté utilisateur
CREATE POLICY sequences_select ON public.document_sequences FOR SELECT TO authenticated
  USING (public.is_org_member(org_id));
CREATE POLICY sequences_admin_update ON public.document_sequences FOR UPDATE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_org_role(org_id, ARRAY['owner', 'admin']));

CREATE POLICY reminder_logs_select ON public.reminder_logs FOR SELECT TO authenticated
  USING (public.is_org_member(org_id));
CREATE POLICY reminder_logs_insert ON public.reminder_logs FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(org_id, ARRAY['owner', 'admin', 'member']));

CREATE POLICY service_req_select ON public.agency_service_requests FOR SELECT TO authenticated
  USING (public.is_org_member(org_id));
CREATE POLICY service_req_insert ON public.agency_service_requests FOR INSERT TO authenticated
  WITH CHECK (public.is_org_member(org_id) AND user_id = auth.uid());

CREATE POLICY audit_logs_select ON public.audit_logs FOR SELECT TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin', 'accountant']));
CREATE POLICY audit_logs_insert ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (public.is_org_member(org_id) AND (actor_id IS NULL OR actor_id = auth.uid()));

-- Buckets Storage PRIVÉS (jamais publics)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('org-assets', 'org-assets', false, 2097152, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('private-docs', 'private-docs', false, 10485760, ARRAY['application/pdf', 'image/png', 'image/jpeg'])
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY storage_org_read ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id IN ('org-assets', 'private-docs')
    AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    AND public.is_org_member(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY storage_org_write ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('org-assets', 'private-docs')
    AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    AND public.has_org_role(((storage.foldername(name))[1])::uuid, ARRAY['owner', 'admin', 'member'])
  );

CREATE POLICY storage_org_delete ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN ('org-assets', 'private-docs')
    AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    AND public.has_org_role(((storage.foldername(name))[1])::uuid, ARRAY['owner', 'admin'])
  );
