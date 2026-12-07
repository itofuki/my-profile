import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { decisions, migrationNotes } from "./content";

const migrationsDir = fileURLToPath(
  new URL("../../prisma/migrations", import.meta.url),
);

describe("DB 設計ページの説明文", () => {
  it("すべてのマイグレーションに説明がある（追加したら content.ts にも書く）", () => {
    const migrations = readdirSync(migrationsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    expect(Object.keys(migrationNotes).sort()).toEqual(migrations);
  });

  it("説明は日本語・英語の両方がそろっている", () => {
    const texts = [
      ...Object.values(migrationNotes),
      ...decisions.flatMap((d) => [d.title, ...d.body]),
    ];
    for (const text of texts) {
      expect(text.ja.trim(), text.en).not.toBe("");
      expect(text.en.trim(), text.ja).not.toBe("");
    }
  });
});
