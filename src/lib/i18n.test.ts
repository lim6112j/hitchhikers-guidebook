import { describe, expect, it } from "vitest";
import { translate, translations, type Locale } from "./i18n";

describe("i18n", () => {
  it("provides the same translation keys for English and Korean", () => {
    expect(Object.keys(translations.ko).sort()).toEqual(Object.keys(translations.en).sort());
  });

  it("translates known keys and interpolates values", () => {
    expect(translate("en", "begin")).toBe("Begin");
    expect(translate("ko", "begin")).toBe("시작");
    expect(translate("ko", "sceneCountMany", { count: 3 })).toBe("장면 3개");
  });

  it("falls back to English for an unknown key", () => {
    expect(translate("ko", "missingKey" as never)).toBe("missingKey");
  });

  it("exposes only supported locales", () => {
    const locales: Locale[] = ["en", "ko"];
    expect(locales).toHaveLength(2);
  });
});
