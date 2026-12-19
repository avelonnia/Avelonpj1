"use client";

import React from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { SettingsSubnav } from "@/components/settings/SettingsSubnav";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";

export default function SettingsTeamPage() {
  const { dict, locale } = useApp();
  const { teamMembers } = useDemoStore();
  const isFr = locale === "fr";

  return (
    <DashboardShell title={dict.nav.settings}>
      <div className="space-y-6">
        <SettingsSubnav />

        <section className="max-w-3xl rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
          <h2 className="text-base font-bold text-text-primary">
            {isFr ? "Membres de l'organisation" : "Organization members"}
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            {isFr
              ? "Contrôle RBAC via organization_members (owner, admin, member, accountant)."
              : "RBAC controlled via organization_members (owner, admin, member, accountant)."}
          </p>

          <ul className="mt-4 divide-y divide-border-subtle">
            {teamMembers.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between py-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-text-primary">
                    {m.name}
                  </p>
                  <p className="text-xs text-text-secondary">{m.email}</p>
                </div>
                <span className="rounded-full bg-avelonn-violet-soft px-3 py-1 font-mono text-xs font-semibold text-avelonn-violet-deep">
                  {m.role}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </DashboardShell>
  );
}
