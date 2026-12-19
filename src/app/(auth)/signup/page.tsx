import React from "react";
import { SignupForm } from "@/components/auth/SignupForm";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  const supabaseServerReady = isSupabaseConfigured();
  const demoModeAvailable =
    !supabaseServerReady && process.env.AVELONN_LOCAL_DEMO === "1";

  return (
    <SignupForm
      supabaseServerReady={supabaseServerReady}
      demoModeAvailable={demoModeAvailable}
    />
  );
}
