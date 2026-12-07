import { describe, expect, it } from "vitest";
import { isLocale, localePath } from "./config";
import { pickTranslation, translationLocales } from "./translation";

describe("localePath", () => {
  it("日本語は言語を付けない", () => {
    expect(localePath("ja")).toBe("/");
    expect(localePath("ja", "/db")).toBe("/db");
  });

  it("英語は /en を付ける", () => {
    expect(localePath("en")).toBe("/en");
    expect(localePath("en", "/db")).toBe("/en/db");
    expect(localePath("en", "db")).toBe("/en/db");
  });
});

describe("isLocale", () => {
  it("対応している言語だけ true", () => {
    expect(isLocale("ja")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("fr")).toBe(false);
    expect(isLocale("")).toBe(false);
  });
});

describe("pickTranslation", () => {
  const ja = { locale: "ja" as const, title: "強み" };
  const en = { locale: "en" as const, title: "Strengths" };

  it("指定した言語の翻訳を選ぶ", () => {
    expect(pickTranslation([ja, en], "en")).toBe(en);
    expect(pickTranslation([en, ja], "ja")).toBe(ja);
  });

  it("英語がなければ日本語にフォールバックする", () => {
    expect(pickTranslation([ja], "en")).toBe(ja);
  });

  it("どちらもなければ undefined", () => {
    expect(pickTranslation([], "en")).toBeUndefined();
  });
});

describe("translationLocales", () => {
  it("英語のときはフォールバック先の日本語も取得する", () => {
    expect(translationLocales("en")).toEqual(["en", "ja"]);
    expect(translationLocales("ja")).toEqual(["ja"]);
  });
});
