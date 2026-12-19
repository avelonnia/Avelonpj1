"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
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

export default function SignupPage() {
  const router = useRouter();
  const supabaseReady = isSupabaseClientConfigured();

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
      toast.error("Supabase n'est pas configuré dans cet environnement.");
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

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-frame px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface-card p-8 shadow-[var(--shadow-card)]">
        <h1 className="text-lg font-bold text-text-primary">
          Créer un compte Avelonn
        </h1>
        <p className="mt-1 text-xs text-text-secondary">
          Facturation FR / UE / US & relances automatisées
        </p>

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
