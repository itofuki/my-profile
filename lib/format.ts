import { defaultLocale, type Locale } from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/dictionaries";

/** 外部リンク（http/https）かどうか */
export const isExternalLink = (href: string): boolean =>
  /^https?:\/\//.test(href);

const englishYearMonth = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  timeZone: "UTC",
});

/**
 * DATE 型の値を年月の形にする（日本語「2024年4月」、英語「Apr 2024」）。
 * DATE は Prisma では UTC の 0 時として返るので、UTC で読む。
 */
export const formatYearMonth = (
  date: Date,
  locale: Locale = defaultLocale,
): string =>
  locale === "en"
    ? englishYearMonth.format(date)
    : `${date.getUTCFullYear()}年${date.getUTCMonth() + 1}月`;

/**
 * 期間を「2024年4月 〜 2025年3月」「Apr 2024 – Present」の形にする。
 * 終了日が now より後なら、予定であることがわかるよう「（見込み）」を付ける
 * （例：卒業見込み）。
 */
export const formatPeriod = (
  start: Date,
  end: Date | null,
  locale: Locale = defaultLocale,
  now: Date = new Date(),
): string => {
  const { period } = dictionaries[locale];
  const separator = locale === "en" ? " – " : " 〜 ";
  const from = formatYearMonth(start, locale);
  if (!end) return `${from}${separator}${period.present}`;
  const suffix = end.getTime() > now.getTime() ? period.expected : "";
  return `${from}${separator}${formatYearMonth(end, locale)}${suffix}`;
};
