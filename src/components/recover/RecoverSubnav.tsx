"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";

export function RecoverSubnav() {
  const pathname = usePathname();
  const { locale, market } = useApp();
  const { opportunities } = useDemoStore();
  const isFr = locale === "fr";

  const openOpps = opportunities.filter(
    (o) => (market === "ALL" || o.marketScope === market) && o.status === "OPEN"
  ).length;

  const tabs = [
    {
      href: "/recover",
      label: isFr ? "File & journaux Resend" : "Queue & Resend logs",
    },
    {
      href: "/recover/opportunities",
      label: isFr ? "Opportunités oubliées" : "Forgotten opportunities",
      count: openOpps,
    },
    {
      href: "/recover/scenarios",
      label: isFr ? "Scénarios & templates FR/EN" : "Scenarios & templates",
    },
  ];

  return (
    <div className="border-b border-border-subtle">
      <nav className="-mb-px flex gap-6 overflow-x-auto">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 pb-3 text-sm font-semibold transition ${
                active
                  ? "border-avelonn-violet text-avelonn-violet-deep"
                  : "border-transparent text-text-secondary hover:text-text-primary"
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span className="rounded-full bg-avelonn-violet-soft px-2 py-0.5 font-mono text-xs font-semibold text-avelonn-violet-deep tabular-nums">
                  {tab.count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
