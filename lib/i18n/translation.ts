import { defaultLocale, type Locale } from "./config";

/**
 * 翻訳の一覧から、指定した言語のものを選ぶ。
 * なければ既定の言語（日本語）のものを返し、それもなければ undefined を返す。
 */
export const pickTranslation = <T extends { locale: Locale }>(
  translations: readonly T[],
  locale: Locale,
): T | undefined =>
  translations.find((t) => t.locale === locale) ??
  translations.find((t) => t.locale === defaultLocale);

/** DB から翻訳を取得するときの条件：指定した言語と、フォールバック先の既定の言語 */
export const translationLocales = (locale: Locale): Locale[] =>
  locale === defaultLocale ? [locale] : [locale, defaultLocale];
