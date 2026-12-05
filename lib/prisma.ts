import "server-only";
import { createPrismaClient } from "@/lib/db";

type Client = ReturnType<typeof createPrismaClient>;

// 開発中のホットリロードで接続が増え続けないよう、グローバルに 1 つだけ保持する
const globalForPrisma = globalThis as unknown as { prisma?: Client };

/**
 * PrismaClient を返す。最初に呼ばれたときに作る。
 * モジュールの読み込み時に作らないのは、DATABASE_URL のないビルド環境（CI など）で
 * ページのモジュールを読み込んだだけでエラーにならないようにするため。
 */
export const getPrisma = (): Client => {
  globalForPrisma.prisma ??= createPrismaClient();
  return globalForPrisma.prisma;
};
