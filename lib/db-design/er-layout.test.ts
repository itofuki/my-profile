import { describe, expect, it } from "vitest";
import type { CatalogConstraint, CatalogTable } from "./catalog";
import { layoutEr } from "./er-layout";

const column = (name: string) => ({
  name,
  type: "integer",
  notNull: true,
  default: null,
});

const pk = (...columns: string[]): CatalogConstraint => ({
  name: `pk_${columns.join("_")}`,
  type: "p",
  columns,
  refTable: null,
  refColumns: null,
  onDelete: null,
  definition: "",
});

const fk = (column: string, refTable: string): CatalogConstraint => ({
  name: `fk_${column}_${refTable}`,
  type: "f",
  columns: [column],
  refTable,
  refColumns: ["id"],
  onDelete: "c",
  definition: "",
});

const table = (
  name: string,
  columns: string[],
  constraints: CatalogConstraint[],
): CatalogTable => ({
  name,
  columns: columns.map(column),
  constraints,
  indexes: [],
});

// a ← b ← c、a ← c（c は層を 1 つ飛ばして a を参照する）、d は単独、e は a と 1 対 1
const tables = [
  table(
    "c",
    ["id", "a_id", "b_id"],
    [pk("id"), fk("a_id", "a"), fk("b_id", "b")],
  ),
  table("a", ["id", "created_at"], [pk("id")]),
  table("d", ["id"], [pk("id")]),
  table("b", ["id", "a_id"], [pk("id"), fk("a_id", "a")]),
  table("e", ["a_id"], [pk("a_id"), fk("a_id", "a")]),
];

describe("layoutEr", () => {
  const layout = layoutEr(tables);
  const box = (name: string) => {
    const found = layout.boxes.find((b) => b.table === name);
    if (!found) throw new Error(name);
    return found;
  };
  const edge = (child: string, parent: string) => {
    const found = layout.edges.find(
      (e) => e.from.table === child && e.to.table === parent,
    );
    if (!found) throw new Error(`${child} → ${parent}`);
    return found;
  };

  it("参照先（親）を左、参照元（子）を右の層に置く", () => {
    expect(box("a").layer).toBe(0);
    expect(box("d").layer).toBe(0);
    expect(box("b").layer).toBe(1);
    expect(box("e").layer).toBe(1);
    // c は a（層 0）と b（層 1）を参照するので層 2
    expect(box("c").layer).toBe(2);
  });

  it("層 0 では、子を持つテーブルを先に置く", () => {
    expect(box("a").y).toBeLessThan(box("d").y);
  });

  it("子の外部キーの行を、親の主キーの行と同じ高さに揃える（重ならなければ）", () => {
    const first = [edge("b", "a"), edge("e", "a")].sort(
      (x, y) => x.from.y - y.from.y,
    )[0];
    expect(first.from.y).toBe(first.to.y);
  });

  it("同じ層の箱は重ならない", () => {
    for (const a of layout.boxes) {
      for (const b of layout.boxes) {
        if (a === b || a.layer !== b.layer) continue;
        const overlap = a.y < b.y + b.height && b.y < a.y + a.height;
        expect(overlap, `${a.table} と ${b.table}`).toBe(false);
      }
    }
  });

  it("層をまたぐ線は、途中の層で箱のすき間を通る", () => {
    const skip = edge("c", "a");
    expect(skip.via).toHaveLength(1);
    const { y } = skip.via[0];
    for (const b of layout.boxes.filter((b) => b.layer === 1)) {
      expect(y < b.y || y > b.y + b.height, b.table).toBe(true);
    }
    expect(edge("b", "a").via).toHaveLength(0);
  });

  it("外部キーだけで一意なら 1 対 1、そうでなければ 1 対多", () => {
    expect(edge("e", "a").many).toBe(false);
    expect(edge("b", "a").many).toBe(true);
  });

  it("created_at / updated_at は図に載せない", () => {
    expect(box("a").columns.map((c) => c.name)).toEqual(["id"]);
  });
});
