"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Search, Users, X } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { formatMoney } from "@/lib/billing/money";
import { interpolate } from "@/lib/i18n";

export function QuickSearchModal() {
  const router = useRouter();
  const { isSearchOpen, setIsSearchOpen, dict, locale } = useApp();
  const { clients, documents } = useDemoStore();
  const [query, setQuery] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen(!isSearchOpen);
      } else if (e.key === "Escape" && isSearchOpen) {
        setIsSearchOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSearchOpen, setIsSearchOpen]);

  if (!isSearchOpen) return null;

  const q = query.trim().toLowerCase();
  const clientById = new Map(clients.map((c) => [c.id, c]));

  const matchingClients = clients.filter(
    (c) =>
      !q ||
      c.displayName.toLowerCase().includes(q) ||
      c.emailPrimary.toLowerCase().includes(q) ||
      (c.siren && c.siren.includes(q)) ||
      (c.vatNumber && c.vatNumber.toLowerCase().includes(q)) ||
      (c.taxId && c.taxId.toLowerCase().includes(q))
  );

  const matchingDocs = documents.filter((d) => {
    const client = clientById.get(d.clientId);
    if (!q) return true;
    return (
      (d.docNumber && d.docNumber.toLowerCase().includes(q)) ||
      (client && client.displayName.toLowerCase().includes(q)) ||
      d.publicNotes.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-avelonn-ink/45 p-4 pt-16 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={dict.topbar.searchPlaceholder}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border-subtle bg-surface-card shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3">
          <Search className="h-4 w-4 text-avelonn-violet" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={dict.topbar.searchPlaceholder}
            className="w-full bg-transparent text-sm text-text-primary placeholder:text-text-secondary focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            className="rounded-lg p-1 text-text-secondary hover:bg-surface-hover"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 space-y-4 overflow-y-auto p-4">
          {matchingDocs.length === 0 && matchingClients.length === 0 ? (
            <p className="py-6 text-center text-sm text-text-secondary">
              {interpolate(dict.toasts.searchNoMatch, { query })}
            </p>
          ) : (
            <>
              {matchingDocs.length > 0 && (
                <div>
                  <p className="px-2 text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    {dict.pilot.recentDocsTitle}
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {matchingDocs.slice(0, 5).map((doc) => {
                      const client = clientById.get(doc.clientId);
                      const href =
                        doc.docType === "QUOTE"
                          ? `/quotes/${doc.id}`
                          : `/invoices/${doc.id}`;
                      return (
                        <li key={doc.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setIsSearchOpen(false);
                              router.push(href);
                            }}
                            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-surface-hover"
                          >
                            <span className="flex items-center gap-2.5">
                              <FileText className="h-4 w-4 text-avelonn-violet" />
                              <span>
                                <span className="block font-mono text-xs font-semibold text-text-primary">
                                  {doc.docNumber ?? dict.pilot.draftLabel}
                                </span>
                                <span className="block text-xs text-text-secondary">
                                  {client?.displayName}
                                </span>
                              </span>
                            </span>
                            <span className="font-mono text-sm font-semibold text-text-primary tabular-nums">
                              {formatMoney(doc.totalCents, doc.currency, locale)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {matchingClients.length > 0 && (
                <div>
                  <p className="px-2 text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    {dict.nav.clients}
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {matchingClients.map((client) => (
                      <li key={client.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setIsSearchOpen(false);
                            router.push(`/clients/${client.id}`);
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-surface-hover"
                        >
                          <span className="flex items-center gap-2.5">
                            <Users className="h-4 w-4 text-status-info" />
                            <span>
                              <span className="block text-sm font-medium text-text-primary">
                                {client.displayName}
                              </span>
                              <span className="block text-xs text-text-secondary">
                                {client.emailPrimary}
                              </span>
                            </span>
                          </span>
                          <span className="rounded-full bg-surface-frame px-2.5 py-0.5 font-mono text-xs font-semibold text-text-secondary">
                            {client.countryCode}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
