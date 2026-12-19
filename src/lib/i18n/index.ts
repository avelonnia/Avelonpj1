import type { Locale } from "@/lib/billing/money";
import { fr, type TranslationDict } from "./fr";
import { en } from "./en";

const DICTIONARIES: Record<Locale, TranslationDict> = {
  fr,
  en,
};

export function getDictionary(locale: Locale): TranslationDict {
  return DICTIONARIES[locale];
}

export function interpolate(
  template: string,
  vars: Record<string, string | number>
): string {
  return Object.entries(vars).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template
  );
}
