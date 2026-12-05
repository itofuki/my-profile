/**
 * 初期データを投入する: npm run db:seed
 *
 * 1 つのトランザクションで「全削除 → 投入」するので、何度実行しても同じ状態になる。
 * 途中で失敗した場合はロールバックされ、元のデータが残る。
 *
 * TODO(#12): サンプルの内容を自分の情報に書き換える
 */
import "dotenv/config";
import { createPrismaClient } from "../lib/db";
import { contactEmail, repositoryUrl, siteUrl } from "../lib/site";

const prisma = createPrismaClient();

const date = (s: string) => new Date(`${s}T00:00:00Z`);

// ソースコード中のファイルへのリンク
const sourceUrl = (path: string) => `${repositoryUrl}/blob/main/${path}`;

const highlights = [
  {
    title: "整合性は DB の制約で守る",
    body: "アプリの入力チェックだけに頼らず、CHECK 制約・排他制約・式インデックスで不正なデータを DB 自体が拒否するように設計しています。例えば、学歴の在籍期間が重ならないことを btree_gist の排他制約で保証しています。",
    linkLabel: "マイグレーション SQL を見る",
    linkUrl: sourceUrl(
      "prisma/migrations/20261205064700_redesign_domain_model/migration.sql",
    ),
  },
  {
    title: "制約が効いていることをテストで確かめる",
    body: "不正なデータが拒否されることを、ORM を通さず SQL で直接テストしています。エラーコード（SQLSTATE）と制約名まで確認し、制約を外すとテストが失敗することも確かめています。",
    linkLabel: "DB のテストを見る",
    linkUrl: sourceUrl("tests/db/constraints.db.test.ts"),
  },
  {
    title: "本番運用まで考えて作る",
    body: "マイグレーションは本番デプロイのときだけ適用し、プレビュー環境から本番 DB が変更されないようにしています。アプリのサーバーは DB と同じリージョンに置き、ページ表示ごとの DB との往復を短くしています。",
    linkLabel: "デプロイの仕組みを見る",
    linkUrl: sourceUrl("scripts/vercel-build.sh"),
  },
];

const skillCategories = [
  {
    name: "データベース",
    skills: [
      { name: "PostgreSQL", level: "ADVANCED" },
      { name: "SQL", level: "ADVANCED" },
      { name: "Prisma", level: "INTERMEDIATE" },
    ],
  },
  {
    name: "バックエンド",
    skills: [
      { name: "TypeScript", level: "INTERMEDIATE" },
      { name: "Node.js", level: "INTERMEDIATE" },
    ],
  },
  {
    name: "フロントエンド",
    skills: [
      { name: "React", level: "INTERMEDIATE" },
      { name: "Next.js", level: "INTERMEDIATE" },
    ],
  },
] as const;

const projects = [
  {
    slug: "my-profile",
    title: "プロフィールサイト",
    summary:
      "このサイト。内容はすべて PostgreSQL で管理し、整合性は CHECK 制約・排他制約などの DB 制約で守っている。",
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
    organization: "東京国際工科専門職大学 工科学部",
    title: "情報工学科 AI戦略コース",
    startDate: date("2024-04-01"),
    // 卒業見込み（終了日が未来なら画面に「見込み」と表示される）
    endDate: date("2028-03-31"),
  },
] as const;

async function main() {
  await prisma.$transaction(
    async (tx) => {
      // 外部キーの依存関係の順に削除する
      await tx.projectSkill.deleteMany();
      await tx.project.deleteMany();
      await tx.skill.deleteMany();
      await tx.skillCategory.deleteMany();
      await tx.highlight.deleteMany();
      await tx.socialLink.deleteMany();
      await tx.career.deleteMany();
      await tx.profile.deleteMany();

      await tx.profile.create({
        data: {
          name: "伊東颯紀",
          headline: "データベースに強い Web エンジニア志望",
          summary: "ここに自己紹介を書きます。",
          location: "東京都",
        },
      });

      await tx.highlight.createMany({
        data: highlights.map((highlight, i) => ({
          ...highlight,
          sortOrder: i,
        })),
      });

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
            name: category.name,
            sortOrder: i,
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

      for (const [i, { skills, ...project }] of projects.entries()) {
        await tx.project.create({
          data: {
            ...project,
            sortOrder: i,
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

      await tx.career.createMany({ data: [...careers] });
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
