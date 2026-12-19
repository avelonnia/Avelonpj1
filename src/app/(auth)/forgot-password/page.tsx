"use client";

import React, { useState } from "react";
import Link from "next/link";
import { z } from "zod";
import { toast } from "sonner";
import {
  createSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabase/client";

const resetSchema = z.object({
  email: z.string().trim().email("Adresse email invalide"),
});

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = resetSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Email invalide");
      return;
    }
    setError("");

    if (!isSupabaseClientConfigured()) {
      toast.info("Si un compte existe, un lien de réinitialisation a été préparé.");
      setSent(true);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/settings`,
    });
    // Always return generic confirmation to prevent account enumeration
    setSent(true);
    toast.success("Si un compte existe, un email de réinitialisation a été envoyé.");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-frame px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface-card p-8 shadow-[var(--shadow-card)]">
        <h1 className="text-lg font-bold text-text-primary">
          Réinitialiser le mot de passe
        </h1>
        <p className="mt-1 text-xs text-text-secondary">
          Le lien de réinitialisation est à usage unique et expire rapidement.
        </p>

        {sent ? (
          <div className="mt-6 rounded-xl bg-status-paid-bg p-4 text-xs font-medium text-status-paid">
            Vérifiez votre boîte de réception pour réinitialiser votre accès.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                Email du compte
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3.5 py-2.5 text-sm"
              />
              {error && (
                <p className="mt-1 text-xs text-status-overdue">{error}</p>
              )}
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-avelonn-ink px-4 py-2.5 text-sm font-semibold text-white"
            >
              Envoyer le lien
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-text-secondary">
          <Link
            href="/login"
            className="font-semibold text-avelonn-violet-deep hover:underline"
          >
            Retour à la connexion
          </Link>
        </p>
      </div>
    </div>
  );
}
