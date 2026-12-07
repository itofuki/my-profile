/**
 * プロフィールの内容を投入する: npm run db:seed
 * 本番では、デプロイのたびに自動で実行される（scripts/vercel-build.sh）。
 *
 * 1 つのトランザクションで「全削除 → 投入」するので、何度実行しても同じ状態になる。
 * 途中で失敗した場合はロールバックされ、元のデータが残る。
 *
 * 翻訳が必要な項目は { ja, en } の形で書き、*_translation テーブルに入れる（#26）。
 *
 * TODO(#12): キャッチコピー・自己紹介・スキルを自分の内容に書き換える
 */
import "dotenv/config";
import type { Locale } from "../app/generated/prisma/enums";
import { createPrismaClient } from "../lib/db";
import { contactEmail, repositoryUrl, siteUrl } from "../lib/site";

const prisma = createPrismaClient();

const date = (s: string) => new Date(`${s}T00:00:00Z`);

// ソースコード中のファイルへのリンク
const sourceUrl = (path: string) => `${repositoryUrl}/blob/main/${path}`;

type Translated<T> = Record<Locale, T>;

/** { ja, en } を翻訳テーブルに入れる行の配列にする */
const toRows = <T extends object>(translated: Translated<T>) =>
  (Object.entries(translated) as [Locale, T][]).map(([locale, fields]) => ({
    locale,
    ...fields,
  }));

const profile: Translated<{
  name: string;
  headline: string;
  summary: string;
  location: string | null;
}> = {
  ja: {
    name: "伊東颯紀",
    headline: "データベースに強い Web エンジニア志望",
    summary: "ここに自己紹介を書きます。",
    location: "東京都",
  },
  en: {
    name: "Fuki Ito",
    headline: "Aspiring web engineer with strong database skills",
    summary: "An introduction will go here.",
    location: "Tokyo, Japan",
  },
};

const highlights: Translated<{
  title: string;
  body: string;
  linkLabel: string | null;
  linkUrl: string | null;
}>[] = [
  {
    ja: {
      title: "整合性は DB の制約で守る",
      body: "アプリの入力チェックだけに頼らず、CHECK 制約・排他制約・式インデックスで不正なデータを DB 自体が拒否するように設計しています。例えば、学歴の在籍期間が重ならないことを btree_gist の排他制約で保証しています。",
      linkLabel: "マイグレーション SQL を見る",
      linkUrl: sourceUrl(
        "prisma/migrations/20261205064700_redesign_domain_model/migration.sql",
      ),
    },
    en: {
      title: "Enforce data integrity with database constraints",
      body: "Rather than relying only on validation in the application, I design the database itself to reject invalid data, using CHECK constraints, exclusion constraints and expression indexes. For example, a btree_gist exclusion constraint guarantees that education periods never overlap.",
      linkLabel: "View the migration SQL",
      linkUrl: sourceUrl(
        "prisma/migrations/20261205064700_redesign_domain_model/migration.sql",
      ),
    },
  },
  {
    ja: {
      title: "制約が効いていることをテストで確かめる",
      body: "不正なデータが拒否されることを、ORM を通さず SQL で直接テストしています。エラーコード（SQLSTATE）と制約名まで確認し、制約を外すとテストが失敗することも確かめています。",
      linkLabel: "DB のテストを見る",
      linkUrl: sourceUrl("tests/db/constraints.db.test.ts"),
    },
    en: {
      title: "Prove the constraints work with tests",
      body: "I test with plain SQL, not through the ORM, that invalid data is rejected. Each test checks the error code (SQLSTATE) and the constraint name, and I have confirmed that the tests fail when a constraint is removed.",
      linkLabel: "View the database tests",
      linkUrl: sourceUrl("tests/db/constraints.db.test.ts"),
    },
  },
  {
    ja: {
      title: "本番運用まで考えて作る",
      body: "マイグレーションは本番デプロイのときだけ適用し、プレビュー環境から本番 DB が変更されないようにしています。アプリのサーバーは DB と同じリージョンに置き、ページ表示ごとの DB との往復を短くしています。",
      linkLabel: "デプロイの仕組みを見る",
      linkUrl: sourceUrl("scripts/vercel-build.sh"),
    },
    en: {
      title: "Build with production operations in mind",
      body: "Migrations run only on production deployments, so preview environments never change the production database. The application servers run in the same region as the database to keep the round trips on every page view short.",
      linkLabel: "See how deployment works",
      linkUrl: sourceUrl("scripts/vercel-build.sh"),
    },
  },
];

// スキル名は固有名詞なので翻訳しない
const skillCategories = [
  {
    name: { ja: { name: "データベース" }, en: { name: "Database" } },
    skills: [
      { name: "PostgreSQL", level: "ADVANCED" },
      { name: "SQL", level: "ADVANCED" },
      { name: "Prisma", level: "INTERMEDIATE" },
    ],
  },
  {
    name: { ja: { name: "バックエンド" }, en: { name: "Backend" } },
    skills: [
      { name: "TypeScript", level: "INTERMEDIATE" },
      { name: "Node.js", level: "INTERMEDIATE" },
    ],
  },
  {
    name: { ja: { name: "フロントエンド" }, en: { name: "Frontend" } },
    skills: [
      { name: "React", level: "INTERMEDIATE" },
      { name: "Next.js", level: "INTERMEDIATE" },
    ],
  },
] as const satisfies {
  name: Translated<{ name: string }>;
  skills: readonly { name: string; level: string }[];
}[];

const projects = [
  {
    slug: "my-profile",
    text: {
      ja: {
        title: "プロフィールサイト",
        summary:
          "このサイト。内容はすべて PostgreSQL で管理し、整合性は CHECK 制約・排他制約などの DB 制約で守っている。",
        description: null,
      },
      en: {
        title: "Profile website",
        summary:
          "This site. All content is managed in PostgreSQL, and integrity is enforced by database constraints such as CHECK and exclusion constraints.",
        description: null,
      },
    } satisfies Translated<{
      title: string;
      summary: string;
      description: string | null;
    }>,
    url: siteUrl,
    repoUrl: repositoryUrl,
    startedOn: date("2026-01-10"),
    endedOn: null,
    skills: ["PostgreSQL", "SQL", "Prisma", "Next.js", "TypeScript"],
  },
];

const careers = [
  {
    kind: "EDUCATION",
    text: {
      ja: {
        organization: "東京国際工科専門職大学 工科学部",
        title: "情報工学科 AI戦略コース",
        description: null,
      },
      en: {
        organization:
          "International Professional University of Technology in Tokyo, Faculty of Engineering",
        title: "Department of Information Technology, AI Strategy Course",
        description: null,
      },
    } satisfies Translated<{
      organization: string;
      title: string;
      description: string | null;
    }>,
    startDate: date("2024-04-01"),
    // 卒業見込み（終了日が未来なら画面に「見込み」と表示される）
    endDate: date("2028-03-31"),
  },
] as const;

async function main() {
  await prisma.$transaction(
    async (tx) => {
      // 外部キーの依存関係の順に削除する（翻訳は元の行の削除に合わせて CASCADE で消える）
      await tx.projectSkill.deleteMany();
      await tx.project.deleteMany();
      await tx.skill.deleteMany();
      await tx.skillCategory.deleteMany();
      await tx.highlight.deleteMany();
      await tx.socialLink.deleteMany();
      await tx.career.deleteMany();
      await tx.profile.deleteMany();

      // 古いカラム（name など）は #26 の contract で削除するまで日本語の内容も入れる
      await tx.profile.create({
        data: {
          ...profile.ja,
          translations: { create: toRows(profile) },
        },
      });

      for (const [i, highlight] of highlights.entries()) {
        await tx.highlight.create({
          data: {
            ...highlight.ja,
            sortOrder: i,
            translations: { create: toRows(highlight) },
          },
        });
      }

      await tx.socialLink.createMany({
        data: [
          { label: "GitHub", url: "https://github.com/itofuki", sortOrder: 1 },
          { label: "Email", url: `mailto:${contactEmail}`, sortOrder: 2 },
        ],
      });

      // スキル名 → id の対応表（制作物との紐付けに使う）
      const skillIds = new Map<string, number>();
      for (const [i, category] of skillCategories.entries()) {
        const created = await tx.skillCategory.create({
          data: {
            name: category.name.ja.name,
            sortOrder: i,
            translations: { create: toRows<{ name: string }>(category.name) },
            skills: {
              create: category.skills.map((skill, j) => ({
                ...skill,
                sortOrder: j,
              })),
            },
          },
          include: { skills: true },
        });
        for (const skill of created.skills) skillIds.set(skill.name, skill.id);
      }

      for (const [i, { skills, text, ...project }] of projects.entries()) {
        await tx.project.create({
          data: {
            ...project,
            ...text.ja,
            sortOrder: i,
            translations: { create: toRows(text) },
            skills: {
              create: skills.map((name) => {
                const skillId = skillIds.get(name);
                if (skillId === undefined) {
                  throw new Error(`未登録のスキルです: ${name}`);
                }
                return { skillId };
              }),
            },
          },
        });
      }

      for (const { text, ...career } of careers) {
        await tx.career.create({
          data: {
            ...career,
            ...text.ja,
            translations: { create: toRows(text) },
          },
        });
      }
    },
    {
      // 既定の 5 秒では、DB が遠い環境（手元から本番 DB など）で足りないことがあるため延ばす
      timeout: 30_000,
    },
  );
}

main()
  .then(() => console.log("seed: 完了"))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
