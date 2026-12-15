import type { Locale } from "@/lib/i18n/config";

/**
 * DB 設計ページ（/db）の説明文。
 * スキーマの事実（カラム・制約・インデックス）はカタログから自動で取るので、ここには「なぜ」だけを書く。
 * テーブルやマイグレーションを追加したのに説明を書き忘れると、テストが失敗する
 * （tests/db/db-design.db.test.ts と lib/db-design/content.test.ts）。
 */

type Text = Record<Locale, string>;

/** テーブルごとの説明 */
export const tableNotes: Record<string, Text> = {
  profile: {
    ja: "プロフィール本体。1 行だけのテーブルで、CHECK (id = 1) により 2 行目を作れないようにしている。文章は翻訳テーブルに持つ。",
    en: "The profile itself. A single-row table: CHECK (id = 1) makes a second row impossible. Its text lives in the translation table.",
  },
  profile_translation: {
    ja: "プロフィールの言語ごとの文章（名前、キャッチコピー、自己紹介）。",
    en: "Per-language text of the profile (name, headline, introduction).",
  },
  highlight: {
    ja: "トップページの「強み」。並び順だけを持ち、主張と根拠へのリンクは翻訳テーブルに持つ。",
    en: "The strengths on the top page. Holds only the display order; each claim and its supporting link are in the translation table.",
  },
  highlight_translation: {
    ja: "強みの言語ごとの文章とリンク。リンクの表示名と URL は、両方あるか両方ないかのどちらかに制約している。",
    en: "Per-language text and link of a strength. The link label and URL must be both present or both absent.",
  },
  social_link: {
    ja: "GitHub やメールなどのリンク。URL のスキームを http(s):// と mailto: に限り、javascript: などを拒否する。",
    en: "Links such as GitHub and email. URL schemes are limited to http(s):// and mailto:, rejecting javascript: and the like.",
  },
  skill_category: {
    ja: "スキルの分類（データベース、バックエンドなど）。スキルが残っている分類は削除できない。",
    en: "Skill categories (database, backend and so on). A category that still has skills cannot be deleted.",
  },
  skill_category_translation: {
    ja: "分類の言語ごとの名前。同じ言語の中では名前が重複しない。",
    en: "Per-language category names, unique within each language.",
  },
  skill: {
    ja: "スキル。名前は固有名詞なので翻訳しない。lower(name) の一意インデックスで、大文字・小文字の違いだけの重複を防ぐ。",
    en: "Skills. Names are proper nouns, so they are not translated. A unique index on lower(name) prevents duplicates that differ only in case.",
  },
  project: {
    ja: "制作物。slug は URL に使うので形式を制約し、期間は開始日より前に終わらないように制約している。アイコンのパスは、このサイトの /projects/ の下の画像だけを入れられる。",
    en: "Projects. The slug is used in URLs, so its format is constrained; the period cannot end before it starts. The icon path may only point to an image under this site's /projects/.",
  },
  project_translation: {
    ja: "制作物の言語ごとのタイトルと説明。",
    en: "Per-language title and description of a project.",
  },
  project_skill: {
    ja: "制作物とスキルの多対多の中間テーブル。主キーは (project_id, skill_id) の組。",
    en: "Junction table for the many-to-many relation between projects and skills. The primary key is the pair (project_id, skill_id).",
  },
  career: {
    ja: "学歴・職歴。学歴どうしは在籍期間が重ならないことを、排他制約（EXCLUDE USING gist）で保証している。",
    en: "Education and work history. An exclusion constraint (EXCLUDE USING gist) guarantees that education periods never overlap.",
  },
  career_translation: {
    ja: "学歴・職歴の言語ごとの組織名・肩書き・説明。",
    en: "Per-language organization, title and description of a career entry.",
  },
  certification: {
    ja: "合格・取得した資格。取得日は DATE で持ち、画面には年月だけを出す。新しい順に並べるので、取得日に降順のインデックスを付けている。",
    en: "Certifications that have been passed or earned. The date is a DATE and only the year and month are shown. A descending index on it serves the newest-first order.",
  },
  certification_translation: {
    ja: "資格の言語ごとの名前。同じ言語の中では名前が重複しない。",
    en: "Per-language certification names, unique within each language.",
  },
};

/** 設計判断の説明。段落の配列 */
export const decisions: { id: string; title: Text; body: Text[] }[] = [
  {
    id: "normalization",
    title: { ja: "正規化", en: "Normalization" },
    body: [
      {
        ja: "第 3 正規形を基本にしている。表示する文章は言語ごとの翻訳テーブル（*_translation）に分け、言語が増えてもカラムを増やさずに行を増やすだけで済むようにした。",
        en: "The schema follows third normal form. Displayed text is split into per-language translation tables (*_translation), so adding a language adds rows, not columns.",
      },
      {
        ja: "制作物とスキルは多対多なので、中間テーブル project_skill で結ぶ。スキルを配列やカンマ区切りの文字列で持つと、外部キーで存在を保証できず、スキルからの検索にもインデックスが効かない。",
        en: "Projects and skills are many-to-many, so they are joined through project_skill. Storing skills as an array or comma-separated string would lose foreign-key guarantees and indexable lookups from the skill side.",
      },
      {
        ja: "スキルのレベル・経歴の種類・言語のように、値の種類が決まっていてアプリのコードと一緒にしか変わらないものは、参照用のテーブルではなく enum 型にした。JOIN が不要になり、不正な値は型のレベルで拒否される。",
        en: "Value sets that are fixed and only change together with the application code, such as skill levels, career kinds and locales, are enum types rather than lookup tables. No join is needed, and invalid values are rejected by the type itself.",
      },
    ],
  },
  {
    id: "constraints",
    title: {
      ja: "整合性は DB の制約で守る",
      en: "Integrity enforced by constraints",
    },
    body: [
      {
        ja: "アプリの入力チェックだけに頼らず、不正なデータは DB 自体が拒否する。seed、手作業の SQL、将来の別のアプリなど、どこから書き込まれても同じルールが効く。",
        en: "Rather than relying only on validation in the application, the database itself rejects invalid data. The same rules apply whether data comes from the seed, hand-written SQL or a future application.",
      },
      {
        ja: "CHECK 制約：空白だけの文字列（btrim）、URL のスキーム（javascript: の拒否）、期間の前後関係、slug の形式、リンクの表示名と URL の組。",
        en: "CHECK constraints: whitespace-only strings (btrim), URL schemes (rejecting javascript:), period ordering, slug format, and the link label/URL pair.",
      },
      {
        ja: "排他制約：学歴の在籍期間の重なりを、daterange と && 演算子で禁止する。= 演算子を GiST インデックスに載せるために btree_gist 拡張を使い、WHERE で学歴だけに絞っている（職歴やインターンは掛け持ちできる）。",
        en: "Exclusion constraint: overlapping education periods are forbidden with daterange and the && operator. The btree_gist extension lets the = operator use a GiST index, and a WHERE clause limits it to education (work and internships may overlap).",
      },
      {
        ja: "制約が実際に効いていることは、ORM を通さない SQL のテストで、エラーコード（SQLSTATE）と制約名まで確認している。テストは PR ごとに、CI で起動した PostgreSQL に対して実行する。",
        en: "Tests in plain SQL, not through the ORM, confirm that each constraint actually fires, checking the error code (SQLSTATE) and the constraint name. CI runs them on every pull request against a real PostgreSQL instance.",
      },
    ],
  },
  {
    id: "indexes",
    title: { ja: "インデックスの選び方", en: "Choosing indexes" },
    body: [
      {
        ja: "PostgreSQL は外部キーのカラムに自動ではインデックスを作らない。親の行を削除・更新するときの参照チェックや、親からの検索が全件走査にならないよう、外部キーごとに先頭のカラムが一致するインデックスがあるようにしている。",
        en: "PostgreSQL does not index foreign-key columns automatically. Every foreign key has an index whose leading column matches it, so referential checks on parent deletes/updates and lookups from the parent avoid sequential scans.",
      },
      {
        ja: "skill の (category_id, sort_order) は、外部キーのインデックスを兼ねつつ、画面の「分類ごとに並び順で表示」をそのまま満たす。project_skill は主キー (project_id, skill_id) が制作物側の検索をカバーするので、逆方向の skill_id だけ別のインデックスを作っている。",
        en: 'skill (category_id, sort_order) doubles as the foreign-key index and matches the page\'s "by category, in display order" query. In project_skill the primary key (project_id, skill_id) covers lookups by project, so only skill_id gets a separate index.',
      },
      {
        ja: "翻訳テーブルは主キー (元の行の ID, locale) がそのまま「この行の、この言語の翻訳」の検索に使われるので、追加のインデックスは作っていない。",
        en: 'In translation tables the primary key (row id, locale) already serves the "translation of this row in this language" lookup, so no extra index is needed.',
      },
    ],
  },
  {
    id: "on-delete",
    title: {
      ja: "外部キーの削除時の動作",
      en: "ON DELETE behaviour",
    },
    body: [
      {
        ja: "親がなければ意味を持たないデータ（翻訳、制作物とスキルの紐付け）は CASCADE にし、親と一緒に消えるようにしている。",
        en: "Data that means nothing without its parent (translations, project–skill links) uses CASCADE and disappears with the parent.",
      },
      {
        ja: "それ自体が意味を持つデータへの参照（スキルの分類、制作物で使われているスキル）は RESTRICT にしている。誤って削除すると画面から情報が欠けるので、紐付けを外してからでないと削除できないようにした。",
        en: "References to data that stands on its own (a skill's category, skills used by projects) use RESTRICT. Deleting them by mistake would silently remove information from the page, so the links must be removed first.",
      },
    ],
  },
  {
    id: "zero-downtime",
    title: {
      ja: "止めずにスキーマを変える",
      en: "Changing the schema without downtime",
    },
    body: [
      {
        ja: "英語対応でカラムを翻訳テーブルへ移したときは、expand / contract の 3 段階に分けた。新しいテーブルの追加とデータのコピー → アプリが古いカラムを読まないようにする → 古いカラムを削除する、の順で、どのデプロイの最中も、動いているコードが参照するカラムが DB に存在し続けるようにした。",
        en: "When moving columns into translation tables for English support, the change was split into expand/contract steps: add the new tables and copy the data, stop the application from reading the old columns, then drop them. During every deployment, the columns the running code referred to still existed.",
      },
    ],
  },
];

/** マイグレーションごとの説明（キーはマイグレーションのディレクトリ名） */
export const migrationNotes: Record<string, Text> = {
  "20260110050706_init": {
    ja: "Prisma のひな形（User / Post）で作った最初のスキーマ。",
    en: "The first schema, from Prisma's starter template (User / Post).",
  },
  "20261205061546_add_timestamps_and_cascade": {
    ja: "ひな形に作成・更新日時を追加し、投稿の外部キーを CASCADE にして、外部キーのインデックスを追加した。",
    en: "Added created/updated timestamps to the template, made the post foreign key CASCADE, and indexed it.",
  },
  "20261205064700_redesign_domain_model": {
    ja: "プロフィールサイトのモデルに作り直した。ひな形を削除し、プロフィール・スキル・制作物・経歴のテーブルと enum を追加。Prisma で表現できない CHECK 制約・排他制約・式インデックスは SQL で手書きした。名前は snake_case、日時は timestamptz に統一。",
    en: "Redesigned the schema for the profile site: dropped the template and added profile, skill, project and career tables and enums. CHECK constraints, the exclusion constraint and the expression index, which Prisma cannot express, are hand-written SQL. Names are snake_case and timestamps are timestamptz.",
  },
  "20261205192308_add_highlight": {
    ja: "トップページの「強み」のテーブルを追加。リンクの表示名と URL の組を CHECK 制約で保証。",
    en: "Added the table for the strengths on the top page, with a CHECK constraint on the link label/URL pair.",
  },
  "20261207045436_add_translations": {
    ja: "英語対応の expand。翻訳テーブルと locale 型を追加し、既存の文章を日本語の翻訳としてコピーした。古いカラムはまだ残す（動いているコードが読んでいるため）。",
    en: "The expand step of English support: added translation tables and the locale type, and copied existing text as Japanese translations. The old columns stay because the running code still reads them.",
  },
  "20261207055033_allow_null_in_deprecated_columns": {
    ja: "contract の 1 段階目。古いカラムを NULL 許可にし、アプリが読み書きしない状態を本番に出した。",
    en: "Contract step 1: made the old columns nullable and shipped an application that no longer reads or writes them.",
  },
  "20261207060840_drop_columns_moved_to_translations": {
    ja: "contract の 2 段階目。古いカラムを削除した。前の段階が本番に出ているので、デプロイ中も参照するコードがない。",
    en: "Contract step 2: dropped the old columns. With the previous step live, no running code refers to them during deployment.",
  },
  "20261215043234_add_certification": {
    ja: "資格のテーブルと翻訳テーブルを追加。最初から翻訳テーブルの形で作ったので、expand / contract は不要だった。",
    en: "Added the certification table and its translation table. Built in the translation-table shape from the start, so no expand/contract was needed.",
  },
  "20261215043920_add_project_icon": {
    ja: "制作物にアイコンのパスを追加。外部の URL や ../ を含むパスを入れられないよう、CHECK 制約で /projects/ の下の画像に限った。NULL を許すので、既存の行はそのまま使える。",
    en: "Added an icon path to projects. A CHECK constraint limits it to images under /projects/, rejecting external URLs and paths with ../. It is nullable, so existing rows stay valid.",
  },
};
