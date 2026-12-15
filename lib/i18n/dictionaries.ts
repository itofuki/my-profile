import type { CareerKind, SkillLevel } from "@/app/generated/prisma/enums";
import type { ConstraintType, OnDelete } from "@/lib/db-design/catalog";
import type { Locale } from "./config";

/**
 * 画面の固定の文言。DB の内容（プロフィールなど）はここには含めない。
 * 日本語の辞書の形を型にして、英語の辞書に同じキーがすべてあることを型で保証する。
 */
const ja = {
  nav: {
    strengths: "強みを見る",
    dbDesign: "DB 設計を見る",
    switchLanguage: "English",
    linksLabel: "主なリンク",
    tocLabel: "ページ内の目次",
    skipToContent: "本文へ移動",
  },
  sections: {
    strengths: "強み",
    about: "自己紹介",
    skills: "スキル",
    projects: "制作物",
    career: "経歴・資格",
  },
  // 最初の画面に出す要点
  facts: {
    graduation: "卒業見込み",
    certification: "資格",
    published: "公開中の制作物",
    publishedCount: (n: number) => `${n} 件`,
  },
  career: {
    history: "経歴",
    certifications: "資格",
    passed: "合格",
  },
  project: {
    site: "サイト",
    chromeWebStore: "Chrome ウェブストア",
    repository: "リポジトリ",
  },
  period: {
    present: "現在",
    expected: "（見込み）",
    // 経歴の「期間」と「種類（学歴など）」の区切り
    kindSeparator: "・",
  },
  // 段階は「どのくらいできるか」ではなく「どう使ってきたか」で書く（言い過ぎないように）
  skillLevel: {
    BEGINNER: "学習中",
    INTERMEDIATE: "制作で使用",
    ADVANCED: "よく使う",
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
    // OGP 画像に並べる強み（トップの「強み」を短く言い換えたもの）
    ogStrengths: [
      "応用情報技術者 合格",
      "要件から運用まで",
      "チームでの推進",
      "データと AI",
      "品質と安定運用",
      "安全と信頼",
    ],
  },
  empty:
    "プロフィールが登録されていません。npm run db:seed を実行してください。",
  db: {
    title: "DB 設計",
    description:
      "このサイトの PostgreSQL のスキーマ。ER 図、制約、インデックス、設計判断、マイグレーションの履歴。",
    lead: "このページの ER 図・制約・インデックス・マイグレーションの履歴は、ビルド時に PostgreSQL のシステムカタログ（pg_catalog）から読み取って作っています。スキーマの事実を手で書いていないので、スキーマを変えても古くなりません（手で書いているのは「なぜそうしたか」の説明だけです）。",
    back: "トップページへ戻る",
    sections: {
      er: "ER 図",
      decisions: "設計判断",
      tables: "テーブル",
      enums: "enum 型",
      migrations: "マイグレーションの履歴",
      query: "この図と一覧を作っている SQL",
    },
    erNote:
      "左が参照される側（親）、右が参照する側（子）。線の右端の分かれた形は「多」を表す。? は NULL を許可するカラム。created_at / updated_at は全テーブルにあるので図では省略。",
    scrollHint: "図は横にスクロールできます。",
    columns: {
      name: "カラム",
      type: "型",
      nullable: "NULL",
      default: "既定値",
    },
    constraints: "制約",
    indexes: "インデックス",
    onDelete: {
      a: "NO ACTION",
      r: "RESTRICT",
      c: "CASCADE",
      n: "SET NULL",
      d: "SET DEFAULT",
    } satisfies Record<OnDelete, string>,
    constraintType: {
      p: "主キー",
      f: "外部キー",
      u: "一意",
      c: "CHECK",
      x: "排他",
    } satisfies Record<ConstraintType, string>,
    showDetails: (columns: number, constraints: number, indexes: number) =>
      `カラム ${columns}・制約 ${constraints}・インデックス ${indexes} を表示`,
    appliedAt: "適用",
    viewSql: "SQL を見る",
  },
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
    dbDesign: "See the database design",
    switchLanguage: "日本語",
    linksLabel: "Main links",
    tocLabel: "On this page",
    skipToContent: "Skip to content",
  },
  sections: {
    strengths: "Strengths",
    about: "About",
    skills: "Skills",
    projects: "Projects",
    career: "Career & certifications",
  },
  facts: {
    graduation: "Expected graduation",
    certification: "Certification",
    published: "Live projects",
    publishedCount: (n: number) => (n === 1 ? "1 project" : `${n} projects`),
  },
  career: {
    history: "Career",
    certifications: "Certifications",
    passed: "Passed",
  },
  project: {
    site: "Website",
    chromeWebStore: "Chrome Web Store",
    repository: "Repository",
  },
  period: {
    present: "Present",
    expected: " (expected)",
    kindSeparator: " · ",
  },
  skillLevel: {
    BEGINNER: "Learning",
    INTERMEDIATE: "Used in projects",
    ADVANCED: "Used often",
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
    ogStrengths: [
      "Passed Applied IT Engineer Exam",
      "Requirements to operation",
      "Teamwork",
      "Data & AI",
      "Quality & operations",
      "Security & trust",
    ],
  },
  empty: "No profile has been registered. Run npm run db:seed.",
  db: {
    title: "Database design",
    description:
      "The PostgreSQL schema of this site: ER diagram, constraints, indexes, design decisions and migration history.",
    lead: "The ER diagram, constraints, indexes and migration history on this page are read from PostgreSQL's system catalog (pg_catalog) at build time. No schema facts are written by hand, so the page never falls behind the schema; only the explanations of why are hand-written.",
    back: "Back to the top page",
    sections: {
      er: "ER diagram",
      decisions: "Design decisions",
      tables: "Tables",
      enums: "Enum types",
      migrations: "Migration history",
      query: "The SQL behind this diagram and these lists",
    },
    erNote:
      'Referenced tables (parents) are on the left, referencing tables (children) on the right. The forked end of a line means "many". ? marks nullable columns. created_at / updated_at exist in every table and are omitted from the diagram.',
    scrollHint: "Scroll the diagram horizontally.",
    columns: {
      name: "Column",
      type: "Type",
      nullable: "Null",
      default: "Default",
    },
    constraints: "Constraints",
    indexes: "Indexes",
    onDelete: {
      a: "NO ACTION",
      r: "RESTRICT",
      c: "CASCADE",
      n: "SET NULL",
      d: "SET DEFAULT",
    },
    constraintType: {
      p: "Primary key",
      f: "Foreign key",
      u: "Unique",
      c: "CHECK",
      x: "Exclusion",
    },
    showDetails: (columns: number, constraints: number, indexes: number) =>
      `Show ${columns} columns, ${constraints} constraints and ${indexes} indexes`,
    appliedAt: "Applied",
    viewSql: "View SQL",
  },
  notFound: {
    title: "Page not found",
    body: "The page you are looking for does not exist or may have moved.",
    backHome: "Back to the top page",
  },
};

export const dictionaries: Record<Locale, Dictionary> = { ja, en };
