import type { CareerKind, SkillLevel } from "@/app/generated/prisma/enums";

/** 外部リンク（http/https）かどうか */
export const isExternalLink = (href: string): boolean =>
  /^https?:\/\//.test(href);

export const skillLevelLabel: Record<SkillLevel, string> = {
  BEGINNER: "入門",
  INTERMEDIATE: "実務レベル",
  ADVANCED: "得意",
  EXPERT: "専門",
};

export const careerKindLabel: Record<CareerKind, string> = {
  EDUCATION: "学歴",
  WORK: "職歴",
  INTERNSHIP: "インターン",
};

/**
 * DATE 型の値を「2024年4月」の形にする。
 * DATE は Prisma では UTC の 0 時として返るので、UTC で読む。
 */
export const formatYearMonth = (date: Date): string =>
  `${date.getUTCFullYear()}年${date.getUTCMonth() + 1}月`;

/** 期間を「2024年4月 〜 2025年3月」「2024年4月 〜 現在」の形にする */
export const formatPeriod = (start: Date, end: Date | null): string =>
  `${formatYearMonth(start)} 〜 ${end ? formatYearMonth(end) : "現在"}`;
