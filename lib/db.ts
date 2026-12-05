import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/app/generated/prisma/client";
import { withVerifyFullSsl } from "@/lib/connection-string";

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
  });
};
