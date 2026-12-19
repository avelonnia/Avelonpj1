"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
import { AlertCircle, Lock } from "lucide-react";
import {
  createSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabase/client";
import { sanitizeNextPath } from "@/lib/security/redirect";

const loginSchema = z.object({
  email: z.string().trim().email("Adresse email invalide"),
  password: z.string().min(8, "Mot de passe : 8 caractères minimum"),
});

interface LoginFormProps {
  supabaseServerReady: boolean;
  demoModeAvailable: boolean;
}

export function LoginForm({
  supabaseServerReady,
  demoModeAvailable,
}: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/dashboard");

  const supabaseClientReady = isSupabaseClientConfigured();
  const supabaseReady = supabaseServerReady && supabaseClientReady;
  const needsRebuildForClient = supabaseServerReady && !supabaseClientReady;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse({ email, password });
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
          ? "Variables Supabase détectées côté serveur : relancez un Redeploy Vercel pour mettre à jour le navigateur."
          : "Supabase n'est pas encore configuré dans cet environnement."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (error) {
        toast.error("Identifiants invalides ou compte non confirmé.");
        return;
      }
      toast.success("Connexion réussie.");
      router.push(nextPath);
      router.refresh();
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
      router.push(nextPath);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-frame px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface-card p-8 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-avelonn-violet text-sm font-bold text-white">
            A
          </span>
          <div>
            <h1 className="text-lg font-bold text-text-primary">
              Connexion à Avelonn
            </h1>
            <p className="text-xs text-text-secondary">
              Suite Invoice · Recover · Pilot
            </p>
          </div>
        </div>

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
            {needsRebuildForClient ? (
              <p className="text-text-secondary leading-relaxed">
                Les variables Supabase sont présentes côté serveur mais pas dans
                le bundle navigateur. Dans Vercel, lancez{" "}
                <strong className="text-text-primary">Redeploy</strong>.
              </p>
            ) : demoModeAvailable ? (
              <p className="text-text-secondary leading-relaxed">
                Supabase n&apos;est pas configuré. Utilisez le bouton
                d&apos;aperçu démo ci-dessous pour explorer toute l&apos;interface.
              </p>
            ) : (
              <p className="text-text-secondary leading-relaxed">
                Dans{" "}
                <strong className="text-text-primary">
                  Vercel → Settings → Environment Variables
                </strong>
                , ajoutez{" "}
                <code className="font-mono text-text-primary">
                  NEXT_PUBLIC_SUPABASE_URL
                </code>{" "}
                et{" "}
                <code className="font-mono text-text-primary">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </code>{" "}
                (ou{" "}
                <code className="font-mono text-text-primary">
                  AVELONN_LOCAL_DEMO=1
                </code>{" "}
                pour tester sans base), puis cliquez sur{" "}
                <strong className="text-text-primary">Redeploy</strong>.
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              Email professionnel
            </label>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@entreprise.com"
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3.5 py-2.5 text-sm text-text-primary"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-status-overdue">{errors.email}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-text-secondary">
                Mot de passe
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-avelonn-violet-deep hover:underline"
              >
                Mot de passe oublié ?
              </Link>
            </div>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3.5 py-2.5 text-sm text-text-primary"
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
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-avelonn-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-avelonn-ink/90 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            <span>{loading ? "Connexion…" : "Se connecter"}</span>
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
          Pas encore de compte ?{" "}
          <Link
            href="/signup"
            className="font-semibold text-avelonn-violet-deep hover:underline"
          >
            Créer un espace Avelonn
          </Link>
        </p>
      </div>
    </div>
  );
}
