"use client";

import React from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { QuickSearchModal } from "./QuickSearchModal";
import { useApp } from "@/components/providers/AppProvider";

export function DashboardShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  const { dict } = useApp();

  return (
    <div className="flex min-h-screen bg-surface-frame text-text-primary">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={title ?? dict.pilot.title} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="mx-auto w-full max-w-[1440px] border-t border-border-subtle px-4 py-4 text-xs text-text-secondary sm:px-6 lg:px-8">
          {dict.app.disclaimer}
        </footer>
      </div>
      <QuickSearchModal />
    </div>
  );
}
