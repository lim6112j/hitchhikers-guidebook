"use client";

import { useLanguage } from "./language-provider";

export function LanguageToggle() {
  const { locale, setLocale, t } = useLanguage();

  return (
    <div className="language-toggle" role="group" aria-label={t("language")}>
      <button
        type="button"
        className={locale === "en" ? "is-active" : ""}
        aria-pressed={locale === "en"}
        onClick={() => setLocale("en")}
      >
        EN
      </button>
      <button
        type="button"
        className={locale === "ko" ? "is-active" : ""}
        aria-pressed={locale === "ko"}
        onClick={() => setLocale("ko")}
      >
        KO
      </button>
    </div>
  );
}
