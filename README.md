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
npm run dev
```

http://localhost:3000 を開きます。プロフィールの内容は `lib/profile.ts` で編集します。

## npm scripts

| コマンド                          | 内容                                   |
| --------------------------------- | -------------------------------------- |
| `npm run dev`                     | 開発サーバーを起動                     |
| `npm run build` / `start`         | 本番ビルド / 起動                      |
| `npm run lint`                    | ESLint                                 |
| `npm run typecheck`               | 型チェック                             |
| `npm run format` / `format:check` | Prettier で整形 / 確認                 |
| `npm test`                        | Vitest                                 |
| `npm run db:migrate`              | マイグレーションを作成・適用（開発用） |
| `npm run db:deploy`               | マイグレーションを適用（本番用）       |
| `npm run db:studio`               | Prisma Studio                          |

## ディレクトリ構成

```
app/              画面（App Router）
app/generated/    Prisma Client（自動生成・git 管理外）
lib/prisma.ts     PrismaClient（サーバー側でのみ使う）
lib/profile.ts    プロフィールの表示内容
prisma/           スキーマとマイグレーション
```
