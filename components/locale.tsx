"use client";

import { createContext, startTransition, useContext, useOptimistic } from "react";
import { setLocale } from "@/app/actions";
import { LOCALES, texts, type Locale } from "@/lib/i18n";

const LocaleContext = createContext<Locale>("es");

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export function useText() {
  return texts[useContext(LocaleContext)];
}

export function LanguagePicker() {
  const t = useText();
  const [locale, choose] = useOptimistic(useContext(LocaleContext));
  const codes = Object.keys(LOCALES) as Locale[];

  function pick(next: Locale) {
    if (next === locale) return;
    startTransition(async () => {
      choose(next);
      // Offline, the switch simply slides back to the current language.
      await setLocale(next).catch(() => {});
    });
  }

  return (
    <div
      className="language"
      role="group"
      aria-label={t.language}
      style={{ "--picked": codes.indexOf(locale) } as React.CSSProperties}
    >
      {codes.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-label={LOCALES[code].name}
          aria-pressed={code === locale}
          onClick={() => pick(code)}
        >
          {LOCALES[code].short}
        </button>
      ))}
    </div>
  );
}
