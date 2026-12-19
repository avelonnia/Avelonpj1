"use client";

import React, { createContext, useContext, useState } from "react";
import type { MarketCode } from "@/lib/billing/compliance";
import type { Locale } from "@/lib/billing/money";
import { getDictionary } from "@/lib/i18n";
import type { TranslationDict } from "@/lib/i18n/fr";

export type MarketFilter = MarketCode | "ALL";

interface AppContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  market: MarketFilter;
  setMarket: (market: MarketFilter) => void;
  dict: TranslationDict;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isMobileNavOpen: boolean;
  setIsMobileNavOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>("fr");
  const [market, setMarket] = useState<MarketFilter>("ALL");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const dict = getDictionary(locale);

  return (
    <AppContext.Provider
      value={{
        locale,
        setLocale,
        market,
        setMarket,
        dict,
        isSearchOpen,
        setIsSearchOpen,
        isMobileNavOpen,
        setIsMobileNavOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
