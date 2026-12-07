import "server-only";
import { cache } from "react";
import {
  type CatalogEnum,
  type CatalogMigration,
  type CatalogTable,
  enumsSql,
  migrationsSql,
  tablesSql,
} from "@/lib/db-design/catalog";
import { getPrisma } from "@/lib/prisma";

/**
 * DB 設計ページに載せるスキーマの情報を、システムカタログから取得する。
 * SQL は固定の文字列で、外部からの入力を含まないので $queryRawUnsafe で実行する。
 */
export const getDbDesign = cache(async () => {
  const prisma = getPrisma();
  const [tables, enums, migrations] = await Promise.all([
    prisma.$queryRawUnsafe<CatalogTable[]>(tablesSql),
    prisma.$queryRawUnsafe<CatalogEnum[]>(enumsSql),
    prisma.$queryRawUnsafe<CatalogMigration[]>(migrationsSql),
  ]);
  return { tables, enums, migrations };
});

export type DbDesign = Awaited<ReturnType<typeof getDbDesign>>;
