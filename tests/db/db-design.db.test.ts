import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type CatalogMigration,
  type CatalogTable,
  migrationsSql,
  tablesSql,
} from "@/lib/db-design/catalog";
import { tableNotes } from "@/lib/db-design/content";
import { layoutEr } from "@/lib/db-design/er-layout";

// DB 設計ページ（/db）が、実際のスキーマと食い違わないことを確かめる
describe("DB 設計ページとスキーマ", () => {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  let tables: CatalogTable[];

  beforeAll(async () => {
    await client.connect();
    tables = (await client.query<CatalogTable>(tablesSql)).rows;
  });
  afterAll(() => client.end());

  it("カタログからテーブルを読み取れる", () => {
    expect(tables.map((t) => t.name)).toContain("profile");
    expect(tables.map((t) => t.name)).not.toContain("_prisma_migrations");
  });

  it("すべてのテーブルに説明がある（追加したら lib/db-design/content.ts にも書く）", () => {
    expect(Object.keys(tableNotes).sort()).toEqual(
      tables.map((t) => t.name).sort(),
    );
  });

  it("すべての外部キーに、先頭のカラムが一致するインデックスがある", () => {
    // ページの「インデックスの選び方」に書いている設計ルール。
    // PostgreSQL は外部キーに自動でインデックスを作らないので、作り忘れをここで検出する。
    const missing = tables.flatMap((table) =>
      table.constraints
        .filter((c) => c.type === "f")
        .filter((c) => {
          const columns = c.columns ?? [];
          return !table.indexes.some((index) => {
            const indexed = index.definition
              .replace(/^.*?\((.*)\)[^)]*$/, "$1")
              .split(",")
              .map((s) => s.trim().split(" ")[0]);
            return columns.every((col, i) => indexed[i] === col);
          });
        })
        .map((c) => `${table.name}.${c.name}`),
    );
    expect(missing).toEqual([]);
  });

  it("実際のスキーマで ER 図を配置でき、同じ層の箱が重ならない", () => {
    const layout = layoutEr(tables);
    expect(layout.boxes).toHaveLength(tables.length);
    for (const a of layout.boxes) {
      for (const b of layout.boxes) {
        if (a === b || a.layer !== b.layer) continue;
        expect(a.y < b.y + b.height && b.y < a.y + a.height).toBe(false);
      }
    }
  });

  it("マイグレーションの適用日時が、タイムゾーンを含めて正しく読み取れる", async () => {
    const migrations = (await client.query<CatalogMigration>(migrationsSql))
      .rows;
    const { rows } = await client.query<{ name: string; epoch: string }>(
      `SELECT migration_name AS name, extract(epoch FROM finished_at)::text AS epoch
       FROM _prisma_migrations WHERE finished_at IS NOT NULL`,
    );
    expect(migrations.length).toBeGreaterThan(0);
    for (const m of migrations) {
      const expected = Number(rows.find((r) => r.name === m.name)?.epoch);
      expect(new Date(m.finishedAt).getTime() / 1000).toBeCloseTo(expected, 2);
    }
  });
});
