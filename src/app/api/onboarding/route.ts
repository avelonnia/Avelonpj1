import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

const onboardingSchema = z.object({
  legalName: z.string().trim().min(2, "Raison sociale requise"),
  countryCode: z.enum(["FR", "EU", "US"]),
  defaultCurrency: z.string().trim().length(3),
  defaultLocale: z.enum(["fr", "en"]),
  reminderTimezone: z.string().trim().min(3),
  siren: z.string().trim().optional().default(""),
  vatNumber: z.string().trim().optional().default(""),
  ein: z.string().trim().optional().default(""),
  taxRegimeDefault: z.enum([
    "STANDARD",
    "EXEMPT_293B",
    "REVERSE_CHARGE",
    "EXPORT",
    "US_SALES_TAX",
  ]),
  iban: z.string().trim().optional().default(""),
  bic: z.string().trim().optional().default(""),
  achRouting: z.string().trim().optional().default(""),
  achAccount: z.string().trim().optional().default(""),
});

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = onboardingSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const { data: orgId, error: rpcError } = await supabase.rpc(
    "onboarding_create_org",
    {
      p_legal_name: d.legalName,
      p_country_code: d.countryCode,
      p_default_currency: d.defaultCurrency,
      p_default_locale: d.defaultLocale,
      p_timezone: d.reminderTimezone,
    }
  );

  if (rpcError || !orgId) {
    console.error("onboarding_create_org error:", rpcError);
    return NextResponse.json(
      { error: "Unable to create organization" },
      { status: 500 }
    );
  }

  await supabase
    .from("organizations")
    .update({
      siren: d.siren || null,
      vat_number: d.vatNumber || null,
      ein: d.ein || null,
      tax_regime_default: d.taxRegimeDefault,
      bank_details_json: {
        iban: d.iban || null,
        bic: d.bic || null,
        ach_routing: d.achRouting || null,
        ach_account: d.achAccount || null,
      },
      onboarding_completed_at: new Date().toISOString(),
    })
    .eq("id", orgId);

  revalidateTag("org-context", "max");
  revalidatePath("/dashboard");

  return NextResponse.json({ orgId }, { status: 201 });
}
