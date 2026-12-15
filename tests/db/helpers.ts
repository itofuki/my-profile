import { Client, DatabaseError } from "pg";

/** PostgreSQL のエラーコード（SQLSTATE） */
export const SqlState = {
  uniqueViolation: "23505",
  foreignKeyViolation: "23503",
  checkViolation: "23514",
  notNullViolation: "23502",
  exclusionViolation: "23P01",
  invalidTextRepresentation: "22P02",
} as const;

/**
 * トランザクションの中で fn を実行し、最後に必ずロールバックする。
 * テストで入れたデータは DB に残らない。
 */
export const withRollback = async (
  fn: (client: Client) => Promise<void>,
): Promise<void> => {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query("BEGIN");
    await fn(client);
  } finally {
    await client.query("ROLLBACK");
    await client.end();
  }
};

/**
 * SQL が指定した制約違反で失敗することを確かめる。
 * SAVEPOINT で囲むので、失敗したあとも同じトランザクションを使い続けられる。
 */
export const expectViolation = async (
  client: Client,
  sql: string,
  params: unknown[],
  expected: { code: string; constraint?: string },
): Promise<void> => {
  await client.query("SAVEPOINT expect_violation");
  try {
    await client.query(sql, params);
  } catch (e) {
    await client.query("ROLLBACK TO SAVEPOINT expect_violation");
    if (!(e instanceof DatabaseError)) throw e;
    if (e.code !== expected.code) {
      throw new Error(
        `SQLSTATE ${expected.code} を期待したが ${e.code} だった: ${e.message}`,
      );
    }
    if (expected.constraint && e.constraint !== expected.constraint) {
      throw new Error(
        `制約 ${expected.constraint} を期待したが ${e.constraint} だった`,
      );
    }
    return;
  }
  throw new Error(`制約違反で失敗するはずが成功した: ${sql}`);
};
