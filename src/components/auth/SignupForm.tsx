"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
import { AlertCircle } from "lucide-react";
import {
  createSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabase/client";

const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Nom complet requis"),
  email: z.string().trim().email("Adresse email invalide"),
  password: z
    .string()
    .min(8, "Mot de passe : 8 caractères minimum")
    .max(128),
});

interface SignupFormProps {
  supabaseServerReady: boolean;
  demoModeAvailable: boolean;
}

export function SignupForm({
  supabaseServerReady,
  demoModeAvailable,
}: SignupFormProps) {
  const router = useRouter();
  const supabaseClientReady = isSupabaseClientConfigured();
  const supabaseReady = supabaseServerReady && supabaseClientReady;
  const needsRebuildForClient = supabaseServerReady && !supabaseClientReady;

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = signupSchema.safeParse({ fullName, email, password });
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (!nextErr[key]) nextErr[key] = issue.message;
      }
      setErrors(nextErr);
      return;
    }
    setErrors({});

    if (!supabaseReady) {
      toast.error(
        needsRebuildForClient
          ? "Variables Supabase détectées côté serveur : relancez un Redeploy Vercel."
          : "Supabase n'est pas configuré dans cet environnement."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: { full_name: parsed.data.fullName },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(
        "Compte créé. Finalisez la configuration de votre organisation."
      );
      router.push("/onboarding");
    } finally {
      setLoading(false);
    }
  };

  const handleLocalDemo = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/demo-session", { method: "POST" });
      if (!res.ok) {
        toast.error("Mode démo désactivé dans cet environnement.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-frame px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface-card p-8 shadow-[var(--shadow-card)]">
        <h1 className="text-lg font-bold text-text-primary">
          Créer un compte Avelonn
        </h1>
        <p className="mt-1 text-xs text-text-secondary">
          Facturation FR / UE / US & relances automatisées
        </p>

        {!supabaseReady && (
          <div className="mt-5 rounded-xl border border-status-warn/25 bg-status-warn-bg p-3.5 text-xs text-text-primary space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-status-warn">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>
                {needsRebuildForClient
                  ? "Redéploiement Vercel requis"
                  : "Base Supabase non connectée"}
              </span>
            </div>
            <p className="text-text-secondary leading-relaxed">
              {needsRebuildForClient
                ? "Relancez un Redeploy sur Vercel pour injecter les clés Supabase dans le navigateur."
                : demoModeAvailable
                  ? "Supabase n'est pas configuré : vous pouvez entrer directement via l'aperçu démo ci-dessous."
                  : "Ajoutez NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY (ou AVELONN_LOCAL_DEMO=1 pour le mode démo) dans Vercel → Environment Variables, puis cliquez sur Redeploy."}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              Nom complet
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Claire Moreau"
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3.5 py-2.5 text-sm"
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-status-overdue">
                {errors.fullName}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              Email professionnel
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@entreprise.com"
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3.5 py-2.5 text-sm"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-status-overdue">{errors.email}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              Mot de passe (8+ caractères)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3.5 py-2.5 text-sm"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-status-overdue">
                {errors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-avelonn-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-avelonn-ink/90 disabled:opacity-50"
          >
            {loading ? "Création…" : "Commencer"}
          </button>
        </form>

        {!supabaseReady && demoModeAvailable && (
          <div className="mt-4 border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={handleLocalDemo}
              disabled={loading}
              className="w-full rounded-xl border border-avelonn-violet/30 bg-avelonn-violet-soft px-4 py-2.5 text-xs font-semibold text-avelonn-violet-deep hover:bg-avelonn-violet/15"
            >
              Ouvrir l&apos;aperçu démo local
            </button>
          </div>
        )}

        <p className="mt-6 text-center text-xs text-text-secondary">
          Déjà inscrit ?{" "}
          <Link
            href="/login"
            className="font-semibold text-avelonn-violet-deep hover:underline"
          >
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
}
