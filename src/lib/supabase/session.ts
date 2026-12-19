import "server-only";
import { createSupabaseServerClient, isSupabaseConfigured } from "./server";

export interface AuthenticatedOrgContext {
  userId: string;
  email: string | undefined;
  orgId: string;
  role: "owner" | "admin" | "member" | "accountant";
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
}

/**
 * Derives user_id and org_id strictly from verified supabase.auth.getUser()
 * and organization_members. Never trusts client request body identifiers.
 */
export async function getAuthenticatedOrgContext(): Promise<AuthenticatedOrgContext | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: membership } = await supabase
    .from("organization_members")
    .select("org_id, role")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!membership) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email,
    orgId: membership.org_id,
    role: membership.role as AuthenticatedOrgContext["role"],
    supabase,
  };
}
