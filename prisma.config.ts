import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // マイグレーションなど Prisma CLI が使う接続先。
    // Neon では接続プーラー（PgBouncer）経由だとマイグレーションのロックが使えないため、
    // direct 接続（DATABASE_URL_UNPOOLED）があればそちらを使う。
    // アプリは lib/db.ts で DATABASE_URL（pooled）を使う。
    url: process.env["DATABASE_URL_UNPOOLED"] ?? process.env["DATABASE_URL"],
  },
});
