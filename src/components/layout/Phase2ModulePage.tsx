"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";
import { DashboardShell } from "./DashboardShell";
import { useApp } from "@/components/providers/AppProvider";

export function Phase2ModulePage({
  titleFr,
  titleEn,
  descriptionFr,
  descriptionEn,
}: {
  titleFr: string;
  titleEn: string;
  descriptionFr: string;
  descriptionEn: string;
}) {
  const { locale } = useApp();
  const title = locale === "fr" ? titleFr : titleEn;
  const description = locale === "fr" ? descriptionFr : descriptionEn;

  return (
    <DashboardShell title={title}>
      <div className="mx-auto max-w-2xl rounded-2xl border border-border-subtle bg-surface-card p-8 text-center shadow-[var(--shadow-card)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-avelonn-violet-soft text-avelonn-violet">
          <Layers className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-text-primary">{title}</h2>
        <p className="mt-2 text-sm text-text-secondary">{description}</p>
        <div className="mt-4 inline-flex items-center rounded-full bg-avelonn-violet-soft px-3 py-1 text-xs font-semibold text-avelonn-violet-deep">
          {locale === "fr"
            ? "Module planifié en Phase 2"
            : "Scheduled for Phase 2"}
        </div>
        <div className="mt-6">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-avelonn-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-avelonn-ink/90"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>
              {locale === "fr"
                ? "Retour au Dashboard Pilot"
                : "Back to Pilot Dashboard"}
            </span>
          </Link>
        </div>
      </div>
    </DashboardShell>
  );
}
