import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/app/generated/prisma/client";
import { withVerifyFullSsl } from "@/lib/connection-string";

/**
 * 翻訳テーブルへ移行済みで、削除予定の古いカラム（#26 の contract）。
 * Prisma は取得時にモデルの全カラムを SELECT するので、ここで除外して読まないようにする。
 * これが本番に出たあとでカラムを削除すれば、削除の前後どちらのコードが動いていても壊れない。
 * カラムを削除するマイグレーションと同じ PR で、この設定も消す。
 */
const omitDeprecatedColumns = {
  profile: { name: true, headline: true, summary: true, location: true },
  highlight: { title: true, body: true, linkLabel: true, linkUrl: true },
  skillCategory: { name: true },
  project: { title: true, summary: true, description: true },
  career: { organization: true, title: true, description: true },
} as const;

/**
 * PrismaClient を作る。
 * アプリからは lib/prisma.ts のシングルトンを使い、
 * これを直接使うのは seed などのスクリプトだけにする。
 */
export const createPrismaClient = (
  connectionString = process.env.DATABASE_URL,
) => {
  if (!connectionString) {
    throw new Error("DATABASE_URL が設定されていません");
  }
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString: withVerifyFullSsl(connectionString),
    }),
    omit: omitDeprecatedColumns,
  });
};
