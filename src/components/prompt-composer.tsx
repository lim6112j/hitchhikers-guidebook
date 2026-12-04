"use client";

import { ArrowRightIcon, SparkIcon } from "./icons";
import { useLanguage } from "./language-provider";

type PromptComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  loading: boolean;
  disabled?: boolean;
  compact?: boolean;
};

export function PromptComposer({
  value,
  onChange,
  onSubmit,
  loading,
  disabled = false,
  compact = false,
}: PromptComposerProps) {
  const { t } = useLanguage();

  return (
    <form
      className={`prompt-composer ${compact ? "prompt-composer--compact" : ""}`}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label htmlFor={compact ? "next-topic" : "first-topic"} className="sr-only">
        {t("promptLabel")}
      </label>
      <div className="prompt-composer__field">
        <SparkIcon className="prompt-composer__spark" />
        <input
          id={compact ? "next-topic" : "first-topic"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={compact ? t("placeholderCompact") : t("placeholderDefault")}
          maxLength={240}
          disabled={loading || disabled}
          autoComplete="off"
        />
        <button type="submit" disabled={loading || disabled || !value.trim()}>
          <span>{loading ? t("creating") : compact ? t("explore") : t("begin")}</span>
          <ArrowRightIcon />
        </button>
      </div>
      {!compact && <p className="prompt-composer__hint">{t("promptHint")}</p>}
    </form>
  );
}
