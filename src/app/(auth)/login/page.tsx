import React, { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const supabaseServerReady = isSupabaseConfigured();
  const demoModeAvailable =
    !supabaseServerReady && process.env.AVELONN_LOCAL_DEMO === "1";

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface-frame">
          <div className="h-80 w-full max-w-md rounded-2xl skeleton-shimmer" />
        </div>
      }
    >
      <LoginForm
        supabaseServerReady={supabaseServerReady}
        demoModeAvailable={demoModeAvailable}
      />
    </Suspense>
  );
}
