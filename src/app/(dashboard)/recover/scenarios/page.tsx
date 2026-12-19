"use client";

import React from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { RecoverSubnav } from "@/components/recover/RecoverSubnav";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";

export default function RecoverScenariosPage() {
  const { dict, locale } = useApp();
  const {
    organization,
    reminderRules,
    toggleReminderRule,
    updateReminderRule,
  } = useDemoStore();
  const isFr = locale === "fr";

  return (
    <DashboardShell title={dict.nav.scenarios}>
      <div className="space-y-6">
        <RecoverSubnav />

        <div className="rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)]">
          <p className="text-sm font-semibold text-text-primary">
            {isFr ? "Fenêtre d'envoi multi-fuseaux" : "Multi-timezone send window"}
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            {organization.reminderTimezone} · {organization.reminderSendHour}:00 ·{" "}
            {organization.reminderWeekdaysOnly
              ? isFr
                ? "Jours ouvrés uniquement"
                : "Weekdays only"
              : isFr
                ? "Tous les jours"
                : "Every day"}
          </p>
        </div>

        <div className="space-y-4">
          {reminderRules.map((rule) => (
            <section
              key={rule.id}
              className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-avelonn-violet-soft px-2.5 py-0.5 font-mono text-xs font-semibold text-avelonn-violet-deep">
                    {rule.cycleKey}
                  </span>
                  <h3 className="text-base font-bold text-text-primary">
                    {rule.name}
                  </h3>
                  <span className="rounded-full border border-border-subtle px-2 py-0.5 font-mono text-xs text-text-secondary">
                    {rule.tone}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    toggleReminderRule(rule.id);
                    toast.info(
                      rule.isActive
                        ? isFr
                          ? "Règle désactivée."
                          : "Rule disabled."
                        : isFr
                          ? "Règle activée."
                          : "Rule enabled."
                    );
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    rule.isActive
                      ? "bg-status-paid-bg text-status-paid"
                      : "bg-status-draft-bg text-status-draft"
                  }`}
                >
                  {rule.isActive ? "ACTIVE" : "PAUSED"}
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-text-secondary">
                    Objet FR
                  </label>
                  <input
                    type="text"
                    value={rule.subjectFr}
                    onChange={(e) =>
                      updateReminderRule(rule.id, { subjectFr: e.target.value })
                    }
                    className="w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-xs text-text-primary"
                  />
                  <label className="block text-xs font-semibold text-text-secondary">
                    Corps FR
                  </label>
                  <textarea
                    rows={3}
                    value={rule.bodyFr}
                    onChange={(e) =>
                      updateReminderRule(rule.id, { bodyFr: e.target.value })
                    }
                    className="w-full rounded-xl border border-border-subtle bg-surface-frame p-3 text-xs text-text-primary"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-text-secondary">
                    Subject EN
                  </label>
                  <input
                    type="text"
                    value={rule.subjectEn}
                    onChange={(e) =>
                      updateReminderRule(rule.id, { subjectEn: e.target.value })
                    }
                    className="w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-xs text-text-primary"
                  />
                  <label className="block text-xs font-semibold text-text-secondary">
                    Body EN
                  </label>
                  <textarea
                    rows={3}
                    value={rule.bodyEn}
                    onChange={(e) =>
                      updateReminderRule(rule.id, { bodyEn: e.target.value })
                    }
                    className="w-full rounded-xl border border-border-subtle bg-surface-frame p-3 text-xs text-text-primary"
                  />
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
