"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { APP_NAME } from "@/lib/brand";
import {
  isLocale,
  normalizeLocale,
  translate,
  type Locale,
  type Translate,
} from "@/lib/i18n";

type LanguageContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Translate;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = "flipbook:locale";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let preferred: Locale = "en";
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (isLocale(stored)) preferred = stored;
      else if (navigator.language.toLowerCase().startsWith("ko")) preferred = "ko";
    } catch {
      if (navigator.language.toLowerCase().startsWith("ko")) preferred = "ko";
    }
    const timeout = window.setTimeout(() => {
      setLocaleState(preferred);
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  const setLocale = useCallback((next: Locale) => {
    const normalized = normalizeLocale(next);
    setLocaleState(normalized);
    try {
      localStorage.setItem(STORAGE_KEY, normalized);
    } catch {
      // Language still works for the current session when storage is blocked.
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = locale;
    document.title = APP_NAME;
  }, [locale, ready]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key, values) => translate(locale, key, values),
    }),
    [locale, setLocale],
  );

  if (!ready) {
    return (
      <div className="app-loading" role="status">
        <span className="app-loading__mark">지</span>
        <p>{APP_NAME}</p>
      </div>
    );
  }

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}
