import type { Locale } from "@/app/generated/prisma/enums";

export type { Locale };

export const locales = ["ja", "en"] as const satisfies readonly Locale[];

/** 既定の言語。URL に言語が付かない（`/`）ページはこの言語で表示する */
export const defaultLocale: Locale = "ja";

export const isLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

/**
 * 言語に応じたサイト内のパスを返す。
 * 既定の言語は接頭辞なし（`/`）、それ以外は `/en` のように言語を付ける。
 */
export const localePath = (locale: Locale, path = "/"): string => {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (locale === defaultLocale) return normalized;
  return normalized === "/" ? `/${locale}` : `/${locale}${normalized}`;
};

/** HTML の lang 属性や Intl に渡す言語タグ */
export const htmlLang: Record<Locale, string> = { ja: "ja", en: "en" };
