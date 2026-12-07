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

// 自分の GitHub のリポジトリ
const githubRepo = (name: string) => `https://github.com/itofuki/${name}`;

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
      title: "権限も DB で守る",
      body: "別のアプリ FMS では、Supabase（PostgreSQL）の行レベルセキュリティで、ユーザーが自分のデータだけを読み書きできることを DB 自体が保証しています。14 のテーブルに 35 のポリシーを設定し、時間割の組み立てなどのロジックも PL/pgSQL の関数にまとめています。",
      linkLabel: "FMS のマイグレーションを見る",
      linkUrl: `${githubRepo("FMS")}/tree/main/supabase/migrations`,
    },
    en: {
      title: "Enforce permissions in the database too",
      body: "In another app, FMS, row-level security in Supabase (PostgreSQL) makes the database itself guarantee that users can read and write only their own data. Fourteen tables have 35 policies, and logic such as assembling timetables lives in PL/pgSQL functions.",
      linkLabel: "View the FMS migrations",
      linkUrl: `${githubRepo("FMS")}/tree/main/supabase/migrations`,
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
      body: "マイグレーションは本番デプロイのときだけ適用し、プレビュー環境から本番 DB が変更されないようにしています。ページはデプロイのときに DB から作っておくので、表示のたびに DB へ問い合わせず、DB が停止していてもすぐに表示されます。",
      linkLabel: "デプロイの仕組みを見る",
      linkUrl: sourceUrl("scripts/vercel-build.sh"),
    },
    en: {
      title: "Build with production operations in mind",
      body: "Migrations run only on production deployments, so preview environments never change the production database. Pages are built from the database at deploy time, so page views never query it and stay fast even while the database is suspended.",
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
      { name: "Supabase", level: "INTERMEDIATE" },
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
      { name: "JavaScript", level: "INTERMEDIATE" },
      { name: "Chrome Extensions", level: "INTERMEDIATE" },
    ],
  },
  {
    name: { ja: { name: "機械学習" }, en: { name: "Machine learning" } },
    skills: [
      { name: "Python", level: "BEGINNER" },
      { name: "PyTorch", level: "BEGINNER" },
    ],
  },
] as const satisfies {
  name: Translated<{ name: string }>;
  skills: readonly { name: string; level: string }[];
}[];

// 内容は各リポジトリの README とコードに基づく（数は 2026-12-07 時点）
const projects = [
  {
    slug: "fms",
    text: {
      ja: {
        title: "FMS（学生のキャンパス生活をまとめる Web アプリ）",
        summary:
          "大学の LMS（Moodle）と連携し、時間割・課題の締め切り・出席率・自習室の開放時間をまとめて見られる Web アプリ。DB は Supabase（PostgreSQL）で、権限とロジックを DB 側に持たせている。",
        description: [
          "・14 のテーブルに行レベルセキュリティ（RLS）を設定し、35 のポリシーで「本人のデータだけ」「管理者だけ」を DB が保証する",
          "・時間割の組み立てを PL/pgSQL の関数にまとめ、画面・授業前の通知・カレンダー購読（.ics）がすべて同じ関数を使う",
          "・pg_cron で毎分、通知を送るべき授業や課題を判定する。呼び出し先の URL と共有シークレットは Vault に保存",
          "・39 のマイグレーションでスキーマを管理。表を統合したときは、旧テーブルを名前を変えて残し、問題がないことを確かめてから削除した",
          "・Slack に投稿された時間割の PDF を Gemini で読み取り、形式を検証してから DB に保存する",
        ].join("\n"),
      },
      en: {
        title: "FMS (a web app for students' campus life)",
        summary:
          "A web app that connects to the university's LMS (Moodle) and brings timetables, assignment deadlines, attendance rates and study-room hours together. The database is Supabase (PostgreSQL), and permissions and logic live in the database.",
        description: [
          '- Row-level security on 14 tables with 35 policies, so the database itself guarantees "own data only" and "admins only"',
          "- Timetable assembly is a PL/pgSQL function shared by the UI, pre-class notifications and the calendar feed (.ics)",
          "- pg_cron checks every minute which classes and assignments need a notification; the endpoint URL and shared secret are kept in Vault",
          "- 39 migrations manage the schema. When tables were merged, the old ones were renamed and kept until the change proved safe, then dropped",
          "- Timetable PDFs posted to Slack are read with Gemini and validated before being saved",
        ].join("\n"),
      },
    } satisfies Translated<{
      title: string;
      summary: string;
      description: string | null;
    }>,
    url: "https://fms-iput.app",
    repoUrl: githubRepo("FMS"),
    startedOn: date("2025-09-20"),
    endedOn: null,
    skills: ["Supabase", "PostgreSQL", "SQL", "React", "TypeScript"],
  },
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
  {
    slug: "lms-deadline-badge",
    text: {
      ja: {
        title: "締め切りバッジ for LMS（Chrome 拡張機能）",
        summary:
          "Moodle の課題の締め切りを、ツールバーのバッジと一覧で表示し、締め切り前に通知する Chrome 拡張機能。日本語・英語に対応。",
        description: [
          "・ダッシュボードのタイムラインと同じ Moodle の関数を、ブラウザのログイン状態のまま呼ぶ。パスワードやトークンは扱わない",
          "・LMS の記録は変えず読むだけ。データは端末の中だけに保存する",
          "・サイトの権限は、登録した LMS の分だけを、登録するときに求める",
        ].join("\n"),
      },
      en: {
        title: "LMS Deadline Badge (Chrome extension)",
        summary:
          "A Chrome extension that shows Moodle assignment deadlines as a toolbar badge and a list, and reminds you before they are due. Available in Japanese and English.",
        description: [
          "- Calls the same Moodle function as the dashboard timeline using the browser's existing sign-in; no password or token is handled",
          "- Read-only: it never changes anything in the LMS, and data stays on the device",
          "- Asks for site access only for the registered LMS, at registration time",
        ].join("\n"),
      },
    } satisfies Translated<{
      title: string;
      summary: string;
      description: string | null;
    }>,
    url: null,
    repoUrl: githubRepo("lms-deadline-badge"),
    startedOn: date("2026-12-05"),
    endedOn: null,
    skills: ["JavaScript", "Chrome Extensions"],
  },
  {
    slug: "totp-autofill",
    text: {
      ja: {
        title: "TOTP Autofill（Chrome 拡張機能）",
        summary:
          "ワンタイムパスワード（TOTP）を表示し、指定したログインページの入力欄に自動で入力する Chrome 拡張機能。日本語・英語に対応。",
        description: [
          "・シークレットキーを扱うのは service worker だけにし、ページ上で動くスクリプトには今のコードしか渡さない",
          "・バックアップは、PBKDF2（SHA-256・60 万回）で作った鍵の AES-GCM で暗号化する",
          "・外部への通信は一切しない",
        ].join("\n"),
      },
      en: {
        title: "TOTP Autofill (Chrome extension)",
        summary:
          "A Chrome extension that shows one-time passwords (TOTP) and fills them into the sign-in page you choose. Available in Japanese and English.",
        description: [
          "- Only the service worker touches secret keys; scripts running on web pages receive just the current code",
          "- Backups are encrypted with AES-GCM using a key derived by PBKDF2 (SHA-256, 600,000 iterations)",
          "- Makes no network requests at all",
        ].join("\n"),
      },
    } satisfies Translated<{
      title: string;
      summary: string;
      description: string | null;
    }>,
    url: null,
    repoUrl: githubRepo("totp-autofill"),
    startedOn: date("2026-12-03"),
    endedOn: null,
    skills: ["JavaScript", "Chrome Extensions"],
  },
  {
    slug: "phishing-target-identification",
    text: {
      ja: {
        title:
          "ロゴが消えた・変わった偽サイトのなりすまし先の特定（研究・進行中）",
        summary:
          "大学の授業での研究。偽サイトの画面から、どの国内ブランドのふりをしているかを、ロゴが消えたり変わったりしていても当てられるかを調べている。",
        description: [
          "・EfficientNet-B0 を、ロゴを狙って消す・縮める加工で追加学習し、ランダムに隠す学習と比べる",
          "・撮影はログイン前の公開画面だけで、robots.txt を守る。偽サイトには接続しない",
        ].join("\n"),
      },
      en: {
        title:
          "Identifying the brand a phishing site impersonates when its logo is missing or altered (research, in progress)",
        summary:
          "A university course research project: can a model tell which Japanese brand a phishing page imitates even when the logo has been removed or altered?",
        description: [
          "- Fine-tunes EfficientNet-B0 with augmentations that remove or shrink the logo, compared against random masking",
          "- Captures only public, signed-out pages and respects robots.txt; never connects to phishing sites",
        ].join("\n"),
      },
    } satisfies Translated<{
      title: string;
      summary: string;
      description: string | null;
    }>,
    url: null,
    repoUrl: githubRepo("logo-robust-phishing-target-identification"),
    startedOn: date("2026-12-07"),
    endedOn: null,
    skills: ["Python", "PyTorch"],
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
          "International Professional University of Technology, Faculty of Technology",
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

      // 表示する内容はすべて翻訳テーブルに入れる（元のテーブルの古いカラムは使わない。#26）
      await tx.profile.create({
        data: {
          translations: { create: toRows(profile) },
        },
      });

      for (const [i, highlight] of highlights.entries()) {
        await tx.highlight.create({
          data: {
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
            sortOrder: i,
            translations: {
              create: toRows<{
                title: string;
                summary: string;
                description: string | null;
              }>(text),
            },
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
