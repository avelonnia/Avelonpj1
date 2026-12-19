"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BellRing,
  BookOpen,
  FileCheck2,
  FileText,
  LayoutDashboard,
  LogOut,
  Receipt,
  Settings,
  Sparkles,
  Users,
  Workflow,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import {
  createSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabase/client";

interface NavItem {
  href: string;
  labelKey:
    | "dashboard"
    | "reports"
    | "quotes"
    | "invoices"
    | "expenses"
    | "catalog"
    | "reminders"
    | "opportunities"
    | "scenarios"
    | "clients";
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { dict, market } = useApp();
  const { opportunities } = useDemoStore();

  const opportunitiesCount = opportunities.filter(
    (o) => (market === "ALL" || o.marketScope === market) && o.status === "OPEN"
  ).length;

  const sections: Array<{ title: string; items: NavItem[] }> = [
    {
      title: dict.nav.pilotSection,
      items: [
        { href: "/dashboard", labelKey: "dashboard", icon: LayoutDashboard },
        { href: "/pilot/reports", labelKey: "reports", icon: BarChart3 },
      ],
    },
    {
      title: dict.nav.invoiceSection,
      items: [
        { href: "/quotes", labelKey: "quotes", icon: FileText },
        { href: "/invoices", labelKey: "invoices", icon: FileCheck2 },
        { href: "/expenses", labelKey: "expenses", icon: Receipt },
        { href: "/catalog", labelKey: "catalog", icon: BookOpen },
      ],
    },
    {
      title: dict.nav.recoverSection,
      items: [
        { href: "/recover", labelKey: "reminders", icon: BellRing },
        {
          href: "/recover/opportunities",
          labelKey: "opportunities",
          icon: Sparkles,
          badgeCount: opportunitiesCount,
        },
        { href: "/recover/scenarios", labelKey: "scenarios", icon: Workflow },
      ],
    },
    {
      title: dict.nav.crmSection,
      items: [{ href: "/clients", labelKey: "clients", icon: Users }],
    },
  ];

  return (
    <div className="flex h-full flex-col bg-surface-card">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-border-subtle px-5">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-avelonn-violet text-white shadow-sm">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 19L12 5l7 14" />
              <path d="M8.2 14h7.6" />
            </svg>
          </span>
          <span className="text-base font-bold tracking-tight text-avelonn-ink">
            {dict.app.name}
          </span>
        </Link>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            className="rounded-lg p-1.5 text-text-secondary hover:bg-surface-hover lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <nav
        aria-label="Main navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        {sections.map((section) => (
          <div key={section.title}>
            <p className="px-3 text-xs font-semibold uppercase tracking-wider text-text-secondary">
              {section.title}
            </p>
            <ul className="mt-1.5 space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={`group flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition ${
                        isActive
                          ? "bg-avelonn-violet-soft text-avelonn-violet-deep font-semibold"
                          : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive
                              ? "text-avelonn-violet"
                              : "text-text-secondary group-hover:text-text-primary"
                          }`}
                        />
                        <span>{dict.nav[item.labelKey]}</span>
                      </span>
                      {typeof item.badgeCount === "number" &&
                        item.badgeCount > 0 && (
                          <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-avelonn-violet px-1.5 py-0.5 font-mono text-xs font-semibold text-white tabular-nums">
                            {item.badgeCount}
                          </span>
                        )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className="space-y-3 border-t border-border-subtle p-3">
        <Link
          href="/support/services"
          onClick={onNavigate}
          className="block rounded-2xl border border-border-subtle bg-surface-frame p-3 transition hover:border-avelonn-violet/40 hover:bg-avelonn-violet-soft/40"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-text-primary">
              {dict.nav.agencyCardTitle}
            </span>
            <span className="rounded-full bg-avelonn-violet-soft px-2 py-0.5 font-mono text-xs font-semibold text-avelonn-violet-deep tabular-nums">
              2/3
            </span>
          </div>
          <p className="mt-0.5 text-xs text-text-secondary">
            {dict.nav.agencyCardSubtitle}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border-subtle">
            <div className="h-full w-2/3 rounded-full bg-avelonn-violet" />
          </div>
        </Link>

        <Link
          href="/settings"
          onClick={onNavigate}
          className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
            pathname.startsWith("/settings")
              ? "bg-avelonn-violet-soft text-avelonn-violet-deep font-semibold"
              : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
          }`}
        >
          <Settings className="h-4 w-4" />
          <span>{dict.nav.settings}</span>
        </Link>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-card px-3 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-avelonn-ink text-xs font-semibold text-white">
              AM
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-text-primary">
                Alex Martin
              </p>
              <p className="truncate text-xs text-text-secondary">
                {dict.nav.userRole}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              if (isSupabaseClientConfigured()) {
                const supabase = createSupabaseBrowserClient();
                await supabase.auth.signOut();
              } else {
                await fetch("/api/auth/demo-session", { method: "DELETE" });
              }
              router.push("/login");
              router.refresh();
            }}
            className="rounded-lg p-1.5 text-text-secondary transition hover:bg-surface-hover hover:text-text-primary"
            title={dict.nav.logout}
            aria-label={dict.nav.logout}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  const { isMobileNavOpen, setIsMobileNavOpen } = useApp();

  return (
    <>
      {/* Desktop fixed 248px sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 border-r border-border-subtle bg-surface-card">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {isMobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-avelonn-ink/40 backdrop-blur-xs"
            onClick={() => setIsMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[272px] max-w-[85vw] border-r border-border-subtle bg-surface-card shadow-2xl">
            <SidebarContent onNavigate={() => setIsMobileNavOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}
