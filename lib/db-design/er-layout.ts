import type { CatalogTable } from "./catalog";

/**
 * ER 図の配置を計算する（描画は app/[lang]/db/er-diagram.tsx）。
 *
 * 外部キーの参照先（親）を左、参照元（子）を右に置く「層」の配置にする。
 *   - 層：親を持たないテーブルは 0、それ以外は「親の層の最大 + 1」
 *   - 層 0：名前の順。子を持たないテーブルは最後に置く
 *   - 層 1 以降：子の外部キーのカラムが、親の主キーのカラムと同じ高さに来るように置く
 *     （重なる場合は下にずらす）。線がほぼ水平になり、交差が減る
 * テーブルの数が少ないので、厳密な最適化はしない。
 */

/** 図に載せないカラム（全テーブルにあり、関係を読むのに不要なもの） */
const hiddenColumns = new Set(["created_at", "updated_at"]);

export const layoutSize = {
  boxWidth: 240,
  headerHeight: 30,
  rowHeight: 20,
  paddingY: 6,
  gapX: 70,
  gapY: 28,
} as const;

export type ErColumn = {
  name: string;
  type: string;
  primaryKey: boolean;
  foreignKey: boolean;
  notNull: boolean;
};

export type ErBox = {
  table: string;
  layer: number;
  x: number;
  y: number;
  width: number;
  height: number;
  columns: ErColumn[];
};

export type ErEdge = {
  name: string;
  /** 参照元（子）のテーブルとカラム */
  from: { table: string; column: string; x: number; y: number };
  /** 参照先（親）のテーブルとカラム */
  to: { table: string; column: string; x: number; y: number };
  /** 参照元のカラムが一意なら 1 対 1、そうでなければ 1 対多 */
  many: boolean;
  /**
   * 層を 2 つ以上またぐ線が、途中の層で通る水平の区間（親から子の順）。
   * 箱の裏を通ると別のテーブルとつながっているように見えるので、箱と箱のすき間を通す。
   */
  via: { y: number; x1: number; x2: number }[];
};

export type ErLayout = {
  width: number;
  height: number;
  boxes: ErBox[];
  edges: ErEdge[];
};

type Relation = {
  name: string;
  child: string;
  childColumn: string;
  parent: string;
  parentColumn: string;
  many: boolean;
};

const relationsOf = (tables: CatalogTable[]): Relation[] =>
  tables.flatMap((table) =>
    table.constraints
      .filter((c) => c.type === "f" && c.refTable && c.columns && c.refColumns)
      .map((c) => {
        const columns = c.columns ?? [];
        // 外部キーのカラムだけで一意（主キーまたは一意制約）なら、子は親 1 行につき 1 行
        const unique = table.constraints.some(
          (u) =>
            (u.type === "p" || u.type === "u") &&
            u.columns?.length === columns.length &&
            u.columns.every((col) => columns.includes(col)),
        );
        return {
          name: c.name,
          child: table.name,
          childColumn: columns[0],
          parent: c.refTable ?? "",
          parentColumn: c.refColumns?.[0] ?? "",
          many: !unique,
        };
      }),
  );

const layersOf = (tables: CatalogTable[], relations: Relation[]) => {
  const parents = new Map<string, string[]>();
  for (const r of relations) {
    if (r.child === r.parent) continue; // 自己参照は層に影響させない
    parents.set(r.child, [...(parents.get(r.child) ?? []), r.parent]);
  }
  const layer = new Map<string, number>();
  const visit = (name: string, path: Set<string>): number => {
    const known = layer.get(name);
    if (known !== undefined) return known;
    if (path.has(name)) return 0; // 循環参照は打ち切る
    path.add(name);
    const value = Math.max(
      0,
      ...(parents.get(name) ?? []).map((p) => visit(p, path) + 1),
    );
    path.delete(name);
    layer.set(name, value);
    return value;
  };
  for (const t of tables) visit(t.name, new Set());
  return layer;
};

const columnsOf = (table: CatalogTable): ErColumn[] => {
  const primary = new Set(
    table.constraints.find((c) => c.type === "p")?.columns ?? [],
  );
  const foreign = new Set(
    table.constraints
      .filter((c) => c.type === "f")
      .flatMap((c) => c.columns ?? []),
  );
  return table.columns
    .filter((c) => !hiddenColumns.has(c.name))
    .map((c) => ({
      name: c.name,
      type: c.type,
      primaryKey: primary.has(c.name),
      foreignKey: foreign.has(c.name),
      notNull: c.notNull,
    }));
};

/** 箱の上端から、カラムの行の中央までの距離 */
const rowOffset = (columns: ErColumn[], column: string) => {
  const { headerHeight, rowHeight, paddingY } = layoutSize;
  const i = Math.max(
    0,
    columns.findIndex((c) => c.name === column),
  );
  return headerHeight + paddingY + i * rowHeight + rowHeight / 2;
};

export const layoutEr = (tables: CatalogTable[]): ErLayout => {
  const { boxWidth, headerHeight, rowHeight, paddingY, gapX, gapY } =
    layoutSize;
  const relations = relationsOf(tables);
  const layer = layersOf(tables, relations);
  const layerCount = Math.max(0, ...layer.values()) + 1;
  const hasChildren = new Set(
    relations.filter((r) => r.child !== r.parent).map((r) => r.parent),
  );

  const boxes = new Map<string, ErBox>();
  const makeBox = (table: CatalogTable, l: number): ErBox => {
    const columns = columnsOf(table);
    return {
      table: table.name,
      layer: l,
      x: l * (boxWidth + gapX),
      y: 0,
      width: boxWidth,
      height: headerHeight + columns.length * rowHeight + paddingY * 2,
      columns,
    };
  };

  for (let l = 0; l < layerCount; l++) {
    const inLayer = tables
      .filter((t) => (layer.get(t.name) ?? 0) === l)
      .map((t) => makeBox(t, l));

    // 置きたい y 座標：親とつながるカラムの高さを揃える（層 0 は上から詰める）
    const wanted = new Map<string, number>();
    for (const box of inLayer) {
      const targets = relations
        .filter((r) => r.child === box.table && r.parent !== box.table)
        .flatMap((r) => {
          const parent = boxes.get(r.parent);
          if (!parent) return [];
          return [
            parent.y +
              rowOffset(parent.columns, r.parentColumn) -
              rowOffset(box.columns, r.childColumn),
          ];
        });
      if (targets.length > 0) wanted.set(box.table, Math.min(...targets));
    }

    const ordered =
      l === 0
        ? [...inLayer].sort(
            (a, b) =>
              Number(hasChildren.has(b.table)) -
                Number(hasChildren.has(a.table)) ||
              a.table.localeCompare(b.table),
          )
        : [...inLayer].sort(
            (a, b) =>
              (wanted.get(a.table) ?? Infinity) -
                (wanted.get(b.table) ?? Infinity) ||
              a.table.localeCompare(b.table),
          );

    // 揃えたい位置が上端より上（マイナス）になっても、ここでは打ち切らない（最後に全体をずらす）
    let cursor = l === 0 ? 0 : -Infinity;
    for (const box of ordered) {
      const target = wanted.get(box.table) ?? Math.max(cursor, 0);
      box.y = Math.max(cursor, target);
      cursor = box.y + box.height + gapY;
      boxes.set(box.table, box);
    }
  }

  // いちばん上の箱が y = 0 に来るように、全体を下へずらす
  const top = Math.min(0, ...[...boxes.values()].map((b) => b.y));
  for (const box of boxes.values()) box.y -= top;

  /** 途中の層で、y に最も近い「箱と箱のすき間」の中央を返す */
  const freeY = (l: number, y: number) => {
    const inLayer = [...boxes.values()]
      .filter((b) => b.layer === l)
      .sort((a, b) => a.y - b.y);
    if (inLayer.length === 0) return y;
    const candidates = [
      inLayer[0].y - gapY / 2,
      ...inLayer.map((b, i) =>
        i + 1 < inLayer.length
          ? (b.y + b.height + inLayer[i + 1].y) / 2
          : b.y + b.height + gapY / 2,
      ),
    ];
    return candidates.reduce((best, c) =>
      Math.abs(c - y) < Math.abs(best - y) ? c : best,
    );
  };

  const edges: ErEdge[] = relations.flatMap((r) => {
    const child = boxes.get(r.child);
    const parent = boxes.get(r.parent);
    if (!child || !parent) return [];
    const fromY = child.y + rowOffset(child.columns, r.childColumn);
    const toY = parent.y + rowOffset(parent.columns, r.parentColumn);
    const via = [];
    for (let l = parent.layer + 1; l < child.layer; l++) {
      const x1 = l * (boxWidth + gapX);
      via.push({ y: freeY(l, (fromY + toY) / 2), x1, x2: x1 + boxWidth });
    }
    return [
      {
        name: r.name,
        from: {
          table: r.child,
          column: r.childColumn,
          x: child.x,
          y: fromY,
        },
        to: {
          table: r.parent,
          column: r.parentColumn,
          x: parent.x + parent.width,
          y: toY,
        },
        many: r.many,
        via,
      },
    ];
  });

  const all = [...boxes.values()];
  return {
    width: Math.max(0, ...all.map((b) => b.x + b.width)),
    height: Math.max(0, ...all.map((b) => b.y + b.height)),
    boxes: all,
    edges,
  };
};
