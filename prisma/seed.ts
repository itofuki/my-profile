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
    headline: "使う人の声を聞き、運用まで支える SE 志望",
    summary: [
      "東京国際工科専門職大学 情報工学科 AI 戦略コースの 3 年生です（2028 年 3 月卒業見込み）。",
      "大切にしているのは、使う人が本当に困っていることを聞き取って要件にし、動くシステムとして届け、運用しながら育てることです。チームでは全体を見渡し、メンバーの状況に合わせて進め方を変えて、認識のずれを早めに解消するよう心がけています。",
      "",
      "・学生向けの時間割・課題管理アプリ FMS は、「連絡は Slack、課題は LMS と情報が分かれていて、提出を忘れてしまう」という同級生の声から作り始めました。友人に普段の使い方を聞いて回って要件をまとめ、リリース後も利用者の声を元に、動いている機能を止めずに改善を続けています。",
      "・産学連携の「地域共創デザイン実習」では、ハワイで開かれるサッカーイベント「Pacific Rim Cup」の社会的価値を算出するチームで、リーダーを務めました。考え方の違うメンバーをまとめ、分析の結果をクライアントへ提案・発表するところまでやり遂げました。",
      "・2025 年 11 月から 6 か月の長期インターンでは、物体検出モデル YOLO で競輪選手のペダリング動作を解析するプログラムを作りました。動画のデータの欠けを補い、数値から改善点を考察するところまで担当し、環境を用意しなくても使えるよう実行ファイルにして社内に配布しました。",
      "・2026 年夏の長期インターン（臨地実務実習）では、自治体の業務で使う、衛星写真から土地・家屋の変化を検出する AI システムを、第三者の立場で検証しました。「変化の見落としを限りなくゼロにする」という業務の目標から評価の方法を決め、16 通りの構成を比べて、後任が使える配布用のプログラムと引継ぎ資料を整えました。",
      "・大学を通じて芸能事務所から依頼を受け、タレント管理システムの DB 設計（ER 図）と API の開発を担当しています（現在は中断しており、再開する予定です）。",
      "・塾講師のアルバイトでは、授業に集中できない生徒の原因を対話から探り、塾長と方針をすり合わせて、学習に向かう姿勢を改善しました。",
      "",
      "応用情報技術者試験に合格し、今はデータベーススペシャリスト試験に向けて勉強しています。お客さまの業務を支える、信頼されるシステムを作れる SE を目指しています。",
      "",
      "趣味は、行程を細かく計画して出かける国内旅行と、将棋です。",
    ].join("\n"),
    location: "東京都",
  },
  en: {
    name: "Fuki Ito",
    headline:
      "Aspiring systems engineer who turns users' needs into systems and keeps them running",
    summary: [
      "I am a third-year student in the AI Strategy Course of the Department of Information Technology at the International Professional University of Technology in Tokyo, graduating in March 2028.",
      "What I care about most is listening for what users really struggle with, turning it into requirements, delivering a working system and continuing to improve it in operation. In a team, I try to keep the whole picture in view, adapt how we work to each member's situation and clear up misunderstandings early.",
      "",
      "- I started FMS, a timetable and assignment app for students, after classmates told me they kept missing deadlines because announcements were on Slack and assignments were on the LMS. I gathered requirements by asking friends how they actually work, and since release I have kept improving it based on their feedback without interrupting features in use.",
      "- In the Regional Co-Creation Design Practicum, an industry–academia project, I led a team that estimated the social value of the Pacific Rim Cup, a soccer event held in Hawaii. I brought together members with different views and saw the project through to proposing and presenting our analysis to the client.",
      "- During a six-month internship starting in November 2025, I built a program that analyzes the pedaling of keirin cyclists with the YOLO object detection model. I filled gaps in the video data, drew improvement points from the numbers, and packaged the tool as an executable so colleagues could use it without any setup.",
      "- In a long-term internship in summer 2026, I independently validated an AI system that detects changes to land and buildings in satellite images for a local government's work. I chose how to evaluate it from the business goal of missing as few changes as possible, compared 16 configurations, and prepared a ready-to-run package and handover documents for my successors.",
      "- Through my university, a talent agency asked us to build a talent management system; I am responsible for the database design (ER diagram) and the API. The project is currently paused and is expected to resume.",
      "- As a cram school tutor, I talked with a student who could not focus in class to find the cause, agreed on a new approach with the school director, and helped the student build better study habits.",
      "",
      "I have passed the Applied Information Technology Engineer Examination and am now studying for the Database Specialist Examination. My goal is to become a systems engineer who builds trustworthy systems that support customers' work.",
      "",
      "In my free time I enjoy carefully planned trips around Japan and playing shogi.",
    ].join("\n"),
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
      title: "基礎を体系的に身につけている",
      body: "2025 年 3 月に基本情報技術者試験、7 月に応用情報技術者試験に合格し、今はデータベーススペシャリスト試験に向けて勉強しています。授業で Python・C・C++・JavaScript・MySQL を、独学で TypeScript・Java を学び、AtCoder で論理的に考える力を鍛えています。身につけた基礎は、このサイトや制作物の設計に生かしています。",
      linkLabel: null,
      linkUrl: null,
    },
    en: {
      title: "A solid, systematic foundation",
      body: "I passed Japan's Fundamental Information Technology Engineer Examination in March 2025 and the Applied Information Technology Engineer Examination in July 2025, and am now studying for the Database Specialist Examination. I learned Python, C, C++, JavaScript and MySQL in class and TypeScript and Java on my own, and I sharpen my logical thinking on AtCoder. I apply these fundamentals to the design of this site and my other projects.",
      linkLabel: null,
      linkUrl: null,
    },
  },
  {
    ja: {
      title: "使う人の業務に合わせて、設計から運用まで作る",
      body: "FMS では、同級生に普段の使い方を聞いて回って要件を整理し、学生が毎日確認する時間割・課題の締め切り・出席率を 1 つの画面にまとめました。大学の出席の基準から「あと何回休めるか」を計算する、LMS のログインが切れても前回の内容で表示を続けるなど、実際の使い方に合わせて設計し、通知の定期実行やマイグレーションによる改修まで続けています。",
      linkLabel: "FMS のリポジトリを見る",
      linkUrl: githubRepo("FMS"),
    },
    en: {
      title:
        "Designing around how people actually work, from design to operation",
      body: "For FMS, I gathered requirements by asking classmates how they actually work, and brought the timetable, assignment deadlines and attendance rates they check every day onto one screen. It calculates how many more classes a student can miss under the university's attendance rules and keeps showing the last data when the LMS sign-in expires. I designed it around real use and keep operating it, from scheduled notifications to schema changes through migrations.",
      linkLabel: "View the FMS repository",
      linkUrl: githubRepo("FMS"),
    },
  },
  {
    ja: {
      title: "チームをまとめ、最後までやり遂げる",
      body: "地域共創デザイン実習ではリーダーとして、考え方の違うメンバーの間に立ちました。発言が少ない人には意見を求め、議論が白熱したときは進行役として論点を整理し、クライアントへの提案・発表までやり遂げました。塾講師のアルバイトでも、生徒の様子をこまめに報告し、わからないことは先に同僚へ相談して、ミスを未然に防ぐようにしています。",
      linkLabel: null,
      linkUrl: null,
    },
    en: {
      title: "Bringing a team together and seeing work through",
      body: "As team leader in the Regional Co-Creation Design Practicum, I worked between members with different views. I asked quieter members for their opinions, organized the discussion when it got heated, and saw the project through to our proposal and presentation to the client. As a cram school tutor, I report on students regularly and check with colleagues before acting when I am unsure, to prevent mistakes before they happen.",
      linkLabel: null,
      linkUrl: null,
    },
  },
  {
    ja: {
      title: "業務の目標から、データと AI で確かめる",
      body: "臨地実務実習では、衛星写真から土地・家屋の変化を検出する AI システムを、「変化の見落としを限りなくゼロにする」という業務の目標から評価の方法を決めて検証し、16 通りの構成を比べました。長期インターンでは YOLO で競輪選手のペダリング動作を数値にし、授業ではリッジ回帰で生活習慣から学力を予測するモデルを作って精度を評価しました。",
      linkLabel: null,
      linkUrl: null,
    },
    en: {
      title: "Checking with data and AI, starting from the business goal",
      body: "In my practicum, I validated an AI system that detects changes to land and buildings in satellite images, choosing how to evaluate it from the business goal of missing as few changes as possible, and compared 16 configurations. In an internship I turned keirin cyclists' pedaling into numbers with YOLO, and in class I built a ridge regression model that predicts academic performance from lifestyle habits and evaluated its accuracy.",
      linkLabel: null,
      linkUrl: null,
    },
  },
  {
    ja: {
      title: "品質と安定した運用を、仕組みで守る",
      body: "このサイトでは、不正なデータを DB の制約で拒否し、制約が効くことを SQL のテストで確かめています。変更のたびに CI でテストとビルドを自動で実行し、データの持ち方を変えたときは移行を 3 段階に分けて、公開中のサイトを止めずに切り替えました。障害が起きたときは原因を記録し、再発を防ぐ仕組みを入れています。",
      linkLabel: "DB 設計とテストを見る",
      linkUrl: `${siteUrl}/db`,
    },
    en: {
      title: "Protecting quality and stable operation with automation",
      body: "On this site, database constraints reject invalid data, and SQL tests confirm that each constraint works. CI runs the tests and the build on every change. When I changed how data is stored, I split the migration into three steps and switched over without taking the live site down. When an incident happens, I record the cause and add safeguards so it does not happen again.",
      linkLabel: "View the database design and tests",
      linkUrl: `${siteUrl}/en/db`,
    },
  },
  {
    ja: {
      title: "利用者の安全と信頼を第一に設計する",
      body: "公開している Chrome 拡張機能 2 本は、秘密情報を端末の外に出さない、扱う場所を限定する、必要なサイトの権限だけを求める、という方針で設計し、利用者から ★5 のレビューもいただいています。FMS では行レベルセキュリティで、本人のデータだけを読み書きできることを DB が保証しています。",
      linkLabel: "セキュリティの設計を見る",
      linkUrl: `${githubRepo("totp-autofill")}#セキュリティ`,
    },
    en: {
      title: "Putting users' safety and trust first",
      body: "My two published Chrome extensions are designed so that secrets never leave the device, only a limited part of the code handles them, and they ask only for the site access they need; users have given them five-star reviews. In FMS, row-level security makes the database guarantee that users can read and write only their own data.",
      linkLabel: "View the security design",
      linkUrl: `${githubRepo("totp-autofill")}#english`,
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
      { name: "MySQL", level: "BEGINNER" },
      { name: "MariaDB", level: "INTERMEDIATE" },
    ],
  },
  {
    name: { ja: { name: "バックエンド" }, en: { name: "Backend" } },
    skills: [
      { name: "TypeScript", level: "INTERMEDIATE" },
      { name: "Node.js", level: "INTERMEDIATE" },
      { name: "Express", level: "INTERMEDIATE" },
      { name: "Java", level: "BEGINNER" },
      { name: "Linux", level: "BEGINNER" },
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
  {
    name: { ja: { name: "そのほかの言語" }, en: { name: "Other languages" } },
    skills: [
      { name: "C", level: "BEGINNER" },
      { name: "C++", level: "BEGINNER" },
    ],
  },
] as const satisfies {
  name: Translated<{ name: string }>;
  skills: readonly { name: string; level: string }[];
}[];

// 内容は各リポジトリの README とコードに基づく（数は 2026-12-07 時点）
// アイコンは各リポジトリのものを public/projects/ に置いている（#62）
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
    iconPath: "/projects/fms.svg",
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
    iconPath: "/projects/my-profile.svg",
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
          "Moodle の課題の締め切りを、ツールバーのバッジと一覧で表示し、締め切り前に通知する Chrome 拡張機能。Chrome ウェブストアで公開中。日本語・英語に対応。",
        description: [
          "・ダッシュボードのタイムラインと同じ Moodle の関数を、ブラウザのログイン状態のまま呼ぶ。パスワードやトークンは扱わない",
          "・LMS の記録は変えず読むだけ。データは端末の中だけに保存する",
          "・サイトの権限は、登録した LMS の分だけを、登録するときに求める",
        ].join("\n"),
      },
      en: {
        title: "LMS Deadline Badge (Chrome extension)",
        summary:
          "A Chrome extension that shows Moodle assignment deadlines as a toolbar badge and a list, and reminds you before they are due. Published on the Chrome Web Store, in Japanese and English.",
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
    url: "https://chromewebstore.google.com/detail/lms-deadline-badge-assign/nbdnagfefonadciimfgglcfdnackffcp",
    repoUrl: githubRepo("lms-deadline-badge"),
    iconPath: "/projects/lms-deadline-badge.png",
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
          "ワンタイムパスワード（TOTP）を表示し、指定したログインページの入力欄に自動で入力する Chrome 拡張機能。Chrome ウェブストアで公開中。日本語・英語に対応。",
        description: [
          "・シークレットキーを扱うのは service worker だけにし、ページ上で動くスクリプトには今のコードしか渡さない",
          "・バックアップは、PBKDF2（SHA-256・60 万回）で作った鍵の AES-GCM で暗号化する",
          "・外部への通信は一切しない",
        ].join("\n"),
      },
      en: {
        title: "TOTP Autofill (Chrome extension)",
        summary:
          "A Chrome extension that shows one-time passwords (TOTP) and fills them into the sign-in page you choose. Published on the Chrome Web Store, in Japanese and English.",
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
    url: "https://chromewebstore.google.com/detail/totp-autofill-2fa-code-fi/njoidnfajmpdanoolokbadcndbknhccc",
    repoUrl: githubRepo("totp-autofill"),
    iconPath: "/projects/totp-autofill.png",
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
    iconPath: null,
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
  {
    kind: "INTERNSHIP",
    // 受け入れ先の名前は出さない（本人の希望）
    text: {
      ja: {
        organization: "スポーツの動作解析を行う企業（長期インターン・週 3 日）",
        title: "画像認識による競輪選手のペダリング解析",
        description:
          "物体検出モデル YOLO で、動画からクランクとペダルの動きを取り出し、データの欠けを補ってグラフにするプログラムを作成。数値から改善点を考察し、環境を用意しなくても使えるよう実行ファイルにして社内に配布した。",
      },
      en: {
        organization:
          "Sports motion analysis company (long-term internship, three days a week)",
        title: "Analyzing keirin cyclists' pedaling with image recognition",
        description:
          "Built a program that uses the YOLO object detection model to track the crank and pedals in video, fill gaps in the data and plot the results. Drew improvement points from the numbers and packaged the tool as an executable so colleagues could use it without any setup.",
      },
    } satisfies Translated<{
      organization: string;
      title: string;
      description: string | null;
    }>,
    startDate: date("2025-11-01"),
    endDate: date("2026-04-30"),
  },
  {
    kind: "INTERNSHIP",
    // 受け入れ先と自治体の名前は出さない（本人の希望）
    text: {
      ja: {
        organization: "IT 企業（大学の臨地実務実習）",
        title: "自治体向け AI システムの第三者検証",
        description:
          "衛星写真から土地・家屋の変化を検出する AI を、業務の目標（変化の見落としを限りなくゼロにする）に照らして検証。約 4,000 件の正解データで 16 通りの構成を比べ、運用の提案、配布用のプログラム、引継ぎ資料をまとめた。",
      },
      en: {
        organization: "IT company (university practicum)",
        title: "Independent validation of an AI system for a local government",
        description:
          "Validated an AI that detects changes to land and buildings in satellite images against the business goal of missing as few changes as possible. Compared 16 configurations on about 4,000 labeled parcels and delivered recommendations for operation, a ready-to-run package and handover documents.",
      },
    } satisfies Translated<{
      organization: string;
      title: string;
      description: string | null;
    }>,
    startDate: date("2026-08-24"),
    endDate: date("2026-10-16"),
  },
] as const;

// 合格・取得した資格（日付は合格発表の月。画面には年月だけを出す）
const certifications = [
  {
    name: {
      ja: { name: "応用情報技術者試験" },
      en: { name: "Applied Information Technology Engineer Examination" },
    },
    acquiredOn: date("2025-07-01"),
  },
  {
    name: {
      ja: { name: "基本情報技術者試験" },
      en: { name: "Fundamental Information Technology Engineer Examination" },
    },
    acquiredOn: date("2025-03-01"),
  },
] satisfies { name: Translated<{ name: string }>; acquiredOn: Date }[];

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
      await tx.certification.deleteMany();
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
            translations: {
              create: toRows<{
                organization: string;
                title: string;
                description: string | null;
              }>(text),
            },
          },
        });
      }

      for (const { name, acquiredOn } of certifications) {
        await tx.certification.create({
          data: { acquiredOn, translations: { create: toRows(name) } },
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
