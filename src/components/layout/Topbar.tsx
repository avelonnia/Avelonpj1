"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  FileCheck2,
  FileText,
  Menu,
  Plus,
  Receipt,
  Search,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { useApp, type MarketFilter } from "@/components/providers/AppProvider";
import { interpolate } from "@/lib/i18n";

export function Topbar({ title }: { title: string }) {
  const {
    locale,
    setLocale,
    market,
    setMarket,
    dict,
    setIsSearchOpen,
    setIsMobileNavOpen,
  } = useApp();

  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setCreateMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const marketOptions: Array<{ value: MarketFilter; label: string }> = [
    { value: "ALL", label: dict.topbar.marketAll },
    { value: "FR", label: dict.topbar.marketFR },
    { value: "EU", label: dict.topbar.marketEU },
    { value: "US", label: dict.topbar.marketUS },
  ];

  const handleQuickCreate = (label: string) => {
    setCreateMenuOpen(false);
    toast.info(interpolate(dict.toasts.createAction, { item: label }));
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface-card/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Hamburger + Title */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setIsMobileNavOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface-card text-text-primary transition hover:bg-surface-hover lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight text-text-primary sm:text-lg">
              {title}
            </h1>
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Quick search trigger (Cmd/Ctrl+K) */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="hidden md:flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-frame px-3 py-1.5 text-sm text-text-secondary transition hover:border-avelonn-violet/40 hover:bg-surface-card"
          >
            <Search className="h-4 w-4 text-text-secondary" />
            <span className="max-w-[180px] truncate">
              {dict.topbar.searchPlaceholder}
            </span>
            <kbd className="rounded-md border border-border-subtle bg-surface-card px-1.5 py-0.5 font-mono text-xs text-text-secondary">
              {dict.topbar.searchShortcut}
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface-card text-text-secondary transition hover:bg-surface-hover md:hidden"
            aria-label={dict.topbar.searchPlaceholder}
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Market Filter */}
          <div
            role="group"
            aria-label="Market scope"
            className="hidden sm:inline-flex items-center rounded-xl border border-border-subtle bg-surface-frame p-0.5"
          >
            {marketOptions.map((opt) => {
              const active = market === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMarket(opt.value)}
                  className={`rounded-[10px] px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? "bg-surface-card text-avelonn-violet-deep shadow-xs"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Language Switch FR | EN */}
          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center rounded-xl border border-border-subtle bg-surface-frame p-0.5"
          >
            {(["fr", "en"] as const).map((lang) => {
              const active = locale === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLocale(lang)}
                  className={`rounded-[10px] px-2.5 py-1 font-mono text-xs font-semibold uppercase transition ${
                    active
                      ? "bg-surface-card text-text-primary shadow-xs"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {lang}
                </button>
              );
            })}
          </div>

          {/* Black + Créer dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setCreateMenuOpen((prev) => !prev)}
              aria-expanded={createMenuOpen}
              className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-avelonn-ink/90"
            >
              <Plus className="h-4 w-4" />
              <span>{dict.topbar.create.replace("+ ", "")}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-80" />
            </button>

            {createMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-52 origin-top-right rounded-2xl border border-border-subtle bg-surface-card p-1.5 shadow-xl"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleQuickCreate(dict.topbar.createInvoice)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-text-primary transition hover:bg-surface-hover"
                >
                  <FileCheck2 className="h-4 w-4 text-avelonn-violet" />
                  <span>{dict.topbar.createInvoice}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleQuickCreate(dict.topbar.createQuote)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-text-primary transition hover:bg-surface-hover"
                >
                  <FileText className="h-4 w-4 text-avelonn-violet" />
                  <span>{dict.topbar.createQuote}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleQuickCreate(dict.topbar.createExpense)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-text-primary transition hover:bg-surface-hover"
                >
                  <Receipt className="h-4 w-4 text-avelonn-amber" />
                  <span>{dict.topbar.createExpense}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleQuickCreate(dict.topbar.createClient)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-text-primary transition hover:bg-surface-hover"
                >
                  <UserPlus className="h-4 w-4 text-status-paid" />
                  <span>{dict.topbar.createClient}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Market Switch bar */}
      <div className="flex items-center justify-between border-t border-border-subtle px-4 py-2 sm:hidden">
        <div
          role="group"
          aria-label="Market scope mobile"
          className="inline-flex w-full items-center justify-between rounded-xl border border-border-subtle bg-surface-frame p-0.5"
        >
          {marketOptions.map((opt) => {
            const active = market === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setMarket(opt.value)}
                className={`flex-1 rounded-[10px] py-1 text-xs font-semibold transition ${
                  active
                    ? "bg-surface-card text-avelonn-violet-deep shadow-xs"
                    : "text-text-secondary"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
