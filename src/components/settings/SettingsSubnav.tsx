"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "@/components/providers/AppProvider";

export function SettingsSubnav() {
  const pathname = usePathname();
  const { locale } = useApp();
  const isFr = locale === "fr";

  const tabs = [
    { href: "/settings", label: isFr ? "Profil légal FR/UE/US" : "Legal profile" },
    {
      href: "/settings/billing",
      label: isFr ? "Numérotation, taxes & banque" : "Numbering, tax & bank",
    },
    { href: "/settings/team", label: isFr ? "Équipe & rôles" : "Team & roles" },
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
              className={`whitespace-nowrap border-b-2 pb-3 text-sm font-semibold transition ${
                active
                  ? "border-avelonn-violet text-avelonn-violet-deep"
                  : "border-transparent text-text-secondary hover:text-text-primary"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
