import type { CareerKind, SkillLevel } from "@/app/generated/prisma/enums";
import type { Locale } from "./config";

/**
 * 画面の固定の文言。DB の内容（プロフィールなど）はここには含めない。
 * 日本語の辞書の形を型にして、英語の辞書に同じキーがすべてあることを型で保証する。
 */
const ja = {
  nav: {
    strengths: "強みを見る",
    switchLanguage: "English",
  },
  sections: {
    strengths: "強み",
    about: "About",
    skills: "Skills",
    projects: "Projects",
    career: "Career",
  },
  project: {
    site: "サイト",
    repository: "リポジトリ",
  },
  period: {
    present: "現在",
    expected: "（見込み）",
    // 経歴の「期間」と「種類（学歴など）」の区切り
    kindSeparator: "・",
  },
  skillLevel: {
    BEGINNER: "入門",
    INTERMEDIATE: "実務レベル",
    ADVANCED: "得意",
    EXPERT: "専門",
  } satisfies Record<SkillLevel, string>,
  careerKind: {
    EDUCATION: "学歴",
    WORK: "職歴",
    INTERNSHIP: "インターン",
  } satisfies Record<CareerKind, string>,
  footer: {
    poweredBy:
      "このページの内容はすべて PostgreSQL から取得しています。データの整合性は、アプリではなく DB の制約で守っています。",
    source: "このサイトのソースコード（スキーマ・マイグレーション・テスト）",
  },
  meta: {
    description: (name: string, headline: string) =>
      `${name}（${headline}）のプロフィール`,
  },
  empty:
    "プロフィールが登録されていません。npm run db:seed を実行してください。",
  notFound: {
    title: "ページが見つかりません",
    body: "お探しのページは存在しないか、移動した可能性があります。",
    backHome: "トップページへ戻る",
  },
};

export type Dictionary = typeof ja;

const en: Dictionary = {
  nav: {
    strengths: "See my strengths",
    switchLanguage: "日本語",
  },
  sections: {
    strengths: "Strengths",
    about: "About",
    skills: "Skills",
    projects: "Projects",
    career: "Career",
  },
  project: {
    site: "Website",
    repository: "Repository",
  },
  period: {
    present: "Present",
    expected: " (expected)",
    kindSeparator: " · ",
  },
  skillLevel: {
    BEGINNER: "Beginner",
    INTERMEDIATE: "Intermediate",
    ADVANCED: "Advanced",
    EXPERT: "Expert",
  },
  careerKind: {
    EDUCATION: "Education",
    WORK: "Work",
    INTERNSHIP: "Internship",
  },
  footer: {
    poweredBy:
      "Everything on this page is served from PostgreSQL. Data integrity is enforced by database constraints, not by the application.",
    source: "Source code of this site (schema, migrations and tests)",
  },
  meta: {
    description: (name: string, headline: string) =>
      `Profile of ${name}, ${headline}`,
  },
  empty: "No profile has been registered. Run npm run db:seed.",
  notFound: {
    title: "Page not found",
    body: "The page you are looking for does not exist or may have moved.",
    backHome: "Back to the top page",
  },
};

export const dictionaries: Record<Locale, Dictionary> = { ja, en };
