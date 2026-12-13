# my-profile

Next.js（App Router）+ Prisma + PostgreSQL で作るプロフィールサイト。

| 項目           | 内容                                          |
| -------------- | --------------------------------------------- |
| フレームワーク | Next.js 16 / React 19 / TypeScript            |
| スタイル       | Tailwind CSS v4                               |
| DB             | PostgreSQL + Prisma 7（`@prisma/adapter-pg`） |
| テスト         | Vitest                                        |

## 必要なもの

- Node.js 22 以上（`.nvmrc` 参照）
- PostgreSQL（Docker またはローカルにインストールしたもの）

## セットアップ

```bash
npm install          # postinstall で Prisma Client も生成される
cp .env.example .env # DATABASE_URL などを書き換える
```

### DB を用意する

**Docker を使う場合**

```bash
docker compose up -d
```

`.env` の `POSTGRES_PASSWORD` と `DATABASE_URL` のパスワードを揃えてください。
ローカルの PostgreSQL が 5432 番を使っている場合は、`DB_PORT=5433 docker compose up -d` のようにポートを変え、`DATABASE_URL` も合わせます。

**ローカルの PostgreSQL を使う場合**

[prisma/sql/README.md](prisma/sql/README.md) を参照してください。

### マイグレーションと起動

```bash
npm run db:migrate
npm run db:seed   # サンプルデータを投入（何度実行しても同じ状態になる）
npm run dev
```

http://localhost:3000 を開きます。表示内容はすべて DB から取得しています。初期データは `prisma/seed.ts` で編集します。

本番ではページをビルド時に DB から作ります（静的生成）。そのため `npm run build` にも DB が必要です。

## ドキュメント

- [設計の判断の記録（ADR）](docs/adr/README.md)：PostgreSQL・Neon・Prisma を選んだ理由、DB の制約で整合性を守ること、翻訳テーブル、静的生成
- [DB の運用](docs/db-operations.md)：マイグレーションの進め方（expand / contract）、バックアップと復元、接続とプーリング

## DB 設計

テーブル名・カラム名は snake_case です。整合性はアプリではなく DB の制約で守ります。

| テーブル                    | 内容                             | 主な制約                                                                                                     |
| --------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `profile`                   | プロフィール                     | `CHECK (id = 1)` で 1 行だけに制限                                                                           |
| `highlight`                 | 強み（並び順だけを持つ）         | 主張と根拠へのリンクは `highlight_translation` に言語ごとに持つ。リンクの表示名と URL は両方あるか両方ないか |
| `social_link`               | リンク                           | URL のスキームを `http(s)://` と `mailto:` に限定                                                            |
| `skill_category` / `skill`  | スキル                           | `UNIQUE (lower(name))` で大文字・小文字違いの重複を禁止。使われているカテゴリは削除不可                      |
| `project` / `project_skill` | 制作物と使用スキル（多対多）     | 期間の前後関係、slug の形式。制作物の削除で紐付けも削除、使用中のスキルは削除不可                            |
| `career`                    | 学歴・職歴                       | 期間の前後関係。学歴同士は期間が重ならない（`btree_gist` による排他制約）                                    |
| `*_translation`             | 言語ごとの文章（名前、説明など） | 主キーは（元の行の ID, 言語）。言語は enum 型。元の行の削除で一緒に消える。空白だけの文字列は不可            |

Prisma のスキーマで表現できない制約（CHECK、式インデックス、排他制約）は、マイグレーション SQL に直接書いています。

公開サイトの **DB 設計ページ**（[/db](https://itofuki.dev/db)）では、ER 図・制約・インデックス・マイグレーションの履歴を見られます。これらはビルド時に PostgreSQL のシステムカタログ（`pg_catalog`）から読み取って作るので、スキーマを変えても古くなりません（`lib/db-design/catalog.ts`）。設計判断などの説明文は `lib/db-design/content.ts` にあり、テーブルやマイグレーションを追加したのに説明を書き忘れるとテストが失敗します。

### 多言語対応（日本語・英語）

- URL：日本語は `/`、英語は `/en`（`/ja` は `/` へ転送）。振り分けは `proxy.ts`、ページの実体は `app/[lang]/`
- 翻訳が必要なテーブルごとに `*_translation` テーブルを持つ（主キーは「元の行の ID + 言語」、言語は enum 型 `locale`）
- 英語の翻訳がない項目は日本語で表示する
- スキル名とリンク名は固有名詞なので翻訳しない。画面の固定の文言は `lib/i18n/dictionaries.ts` に持つ
- 列を言語ごとに増やす案、JSONB に入れる案、全テーブル共通の翻訳テーブル（EAV）案は、言語の追加のしやすさと、型・制約・外部キーで整合性を守れるかの観点で採用しなかった

### スキーマを変更したとき

`npm run db:migrate` のあとに `npx prisma generate` を実行し、**`npm run dev` を再起動**してください。開発サーバーは PrismaClient を使い回しているため、再起動しないと新しいテーブルやカラムが見えません（`Cannot read properties of undefined (reading 'findMany')` などのエラーになります）。

### DB の制約のテスト

```bash
npm run test:db
```

`.env` の `DATABASE_URL` の DB に対して、不正なデータが制約で拒否されることを SQL で確かめます。各テストはトランザクション内で実行して最後にロールバックするので、データは残りません。

## 公開（Vercel + Neon）

### 初回の設定

1. [Vercel](https://vercel.com/signup) に GitHub アカウントでサインアップする
2. 「Add New → Project」から `my-profile` リポジトリを Import する（設定は変えずにそのまま Deploy してよい。DB がないので最初のデプロイは失敗する）
3. プロジェクトの「Storage」タブ →「Create Database」→ **Neon** を選んで DB を作り、このプロジェクトに接続する
   - Region は **Singapore**（`vercel.json` のアプリのリージョンと合わせる）、Managed Better Auth と Realtime はオフ、プランは Free
   - 環境変数の Custom Prefix は **`DATABASE`** にする（`DATABASE_URL`（pooled）と `DATABASE_URL_UNPOOLED`（direct）が作られる）
4. 「Deployments」から最新のデプロイを Redeploy する
   - 本番のビルドでテーブルの作成と初期データの投入まで自動で行われる（`scripts/vercel-build.sh`）

### デプロイの仕組み

- `main` に push（PR をマージ）すると本番に、PR を作るとプレビューにデプロイされる
- 本番のデプロイでは「マイグレーション → seed → ビルド」の順に実行する
  - **プロフィールの内容を変えるときは `prisma/seed.ts` を直して PR をマージするだけ**でよい。手で seed を実行する必要はない
  - ページはビルド時に DB から作る（静的生成）ので、seed をビルドより前に実行する。公開中のページは作成済みの HTML なので、閲覧のたびに DB へ問い合わせない。DB が停止していても表示が遅くならない
  - ページは 1 日に 1 回、裏側で作り直す（ISR）。「卒業見込み」のように日付で変わる表示が古くならないようにするため。作り直している間も閲覧者は待たない
  - seed は 1 トランザクションで「全削除 → 投入」するので、失敗しても元の内容が残る
- マイグレーションと seed は本番のデプロイ時だけ実行する。プレビューで実行すると、マージ前の変更が本番 DB に入ってしまうため
- アプリのサーバー（Vercel Functions）は DB と同じシンガポール（`sin1`）で動かす（`vercel.json`）。Neon には東京リージョンがないため、日本から近いシンガポールに両方をそろえ、ページの表示ごとに発生する DB との往復を短くしている
- Prisma CLI は `DATABASE_URL_UNPOOLED` があればそちらを使う（接続プーラー経由ではマイグレーションのロックが使えないため）。アプリは `DATABASE_URL` を使う

### 依存パッケージの更新

- Dependabot が毎週月曜に、更新の PR を作る（`.github/dependabot.yml`）
  - マイナー版・パッチ版は 1 つの PR にまとめる。メジャー版は個別の PR（Prisma と Next.js は関係するパッケージをまとめる）
  - GitHub Actions も同じく毎週更新する
- 更新の PR も、CI とプレビューのデプロイが通ってからマージする。メジャー版はリリースノートを読んでから上げる
- `package.json` の `overrides`：Prisma の CLI が使う `effect` を、脆弱性が直った版にしている。Prisma 自体が直った版を使うようになったら外す

## npm scripts

| コマンド                          | 内容                                                              |
| --------------------------------- | ----------------------------------------------------------------- |
| `npm run dev`                     | 開発サーバーを起動                                                |
| `npm run build` / `start`         | 本番ビルド / 起動                                                 |
| `npm run vercel-build`            | Vercel でのビルド（本番ならマイグレーションと seed も実行）       |
| `npm run lint`                    | ESLint                                                            |
| `npm run typecheck`               | 型チェック                                                        |
| `npm run format` / `format:check` | Prettier で整形 / 確認                                            |
| `npm test`                        | 単体テスト（DB 不要）                                             |
| `npm run test:db`                 | DB の制約のテスト（DB が必要。CI でも PostgreSQL を起動して実行） |
| `npm run db:migrate`              | マイグレーションを作成・適用（開発用）                            |
| `npm run db:deploy`               | マイグレーションを適用（本番用）                                  |
| `npm run db:seed`                 | 初期データを投入                                                  |
| `npm run db:studio`               | Prisma Studio                                                     |

## ディレクトリ構成

```
app/[lang]/       画面（App Router）。lang は ja / en
proxy.ts          言語ごとの URL の振り分け
app/generated/    Prisma Client（自動生成・git 管理外）
lib/db.ts         PrismaClient を作る関数（seed などのスクリプト用）
lib/og/           OGP 画像用のフォントの取得
lib/prisma.ts     アプリ用の PrismaClient（サーバー側でのみ使う）
lib/queries/      画面ごとのデータ取得
lib/i18n/         言語の設定、画面の文言の辞書、翻訳の選び方
lib/db-design/    DB 設計ページ（カタログを読む SQL、ER 図の配置、説明文）
prisma/           スキーマ、マイグレーション、seed
tests/db/         DB の制約のテスト
docs/adr/         設計の判断の記録（ADR）
docs/             DB の運用の手順と方針
```
