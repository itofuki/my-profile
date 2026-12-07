import type { ErEdge, ErLayout } from "@/lib/db-design/er-layout";
import { layoutSize } from "@/lib/db-design/er-layout";

/**
 * ER 図。lib/db-design/er-layout.ts で計算した配置を SVG で描く。
 * サーバーで描くので、ブラウザ側の JavaScript は使わない。
 */
export function ErDiagram({
  layout,
  title,
}: {
  layout: ErLayout;
  title: string;
}) {
  const { headerHeight, rowHeight, paddingY } = layoutSize;
  const margin = 16;
  const width = layout.width + margin * 2;
  const height = layout.height + margin * 2;

  return (
    <svg
      role="img"
      aria-labelledby="er-title"
      viewBox={`${-margin} ${-margin} ${width} ${height}`}
      width={width}
      height={height}
      className="font-mono text-zinc-800 dark:text-zinc-200"
    >
      <title id="er-title">{title}</title>

      {/* 関係の線（箱の下に描く） */}
      <g
        fill="none"
        strokeWidth={1.5}
        className="stroke-sky-700/60 dark:stroke-sky-400/60"
      >
        {layout.edges.map((edge) => {
          const { from, to } = edge;
          return (
            <g key={edge.name}>
              <path d={edgePath(edge)} />
              {/* 親の側：1（縦線） */}
              <path d={`M ${to.x + 8} ${to.y - 6} V ${to.y + 6}`} />
              {/* 子の側：多（カラスの足）または 1 */}
              {edge.many ? (
                <path
                  d={`M ${from.x - 10} ${from.y} L ${from.x} ${from.y - 6} M ${from.x - 10} ${from.y} L ${from.x} ${from.y + 6}`}
                />
              ) : (
                <path d={`M ${from.x - 8} ${from.y - 6} V ${from.y + 6}`} />
              )}
            </g>
          );
        })}
      </g>

      {layout.boxes.map((box) => (
        <g key={box.table} transform={`translate(${box.x} ${box.y})`}>
          <rect
            width={box.width}
            height={box.height}
            rx={8}
            className="fill-white stroke-zinc-300 dark:fill-zinc-950 dark:stroke-zinc-700"
          />
          <path
            d={`M 0 ${headerHeight} H ${box.width}`}
            className="stroke-zinc-300 dark:stroke-zinc-700"
          />
          <text
            x={12}
            y={headerHeight / 2}
            dominantBaseline="central"
            fontSize={13}
            fontWeight={700}
            className="fill-current"
          >
            {box.table}
          </text>
          {box.columns.map((column, i) => {
            const y = headerHeight + paddingY + i * rowHeight + rowHeight / 2;
            const key = [column.primaryKey && "PK", column.foreignKey && "FK"]
              .filter(Boolean)
              .join(" ");
            return (
              <g key={column.name}>
                <text
                  x={12}
                  y={y}
                  dominantBaseline="central"
                  fontSize={10}
                  fontWeight={700}
                  className="fill-sky-700 dark:fill-sky-400"
                >
                  {key}
                </text>
                <text
                  x={58}
                  y={y}
                  dominantBaseline="central"
                  fontSize={12}
                  className="fill-current"
                >
                  {column.name}
                </text>
                <text
                  x={box.width - 12}
                  y={y}
                  dominantBaseline="central"
                  textAnchor="end"
                  fontSize={11}
                  className="fill-zinc-500"
                >
                  {shortType(column.type)}
                  {column.notNull ? "" : "?"}
                </text>
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/**
 * 親の右端から子の左端までの線。途中の層では箱のすき間（via）を水平に通り、
 * その間は滑らかな曲線（3 次ベジェ曲線）でつなぐ。
 */
const edgePath = (edge: ErEdge) => {
  const curve = (x1: number, y1: number, x2: number, y2: number) => {
    const dx = (x2 - x1) / 2;
    return `C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
  };
  let d = `M ${edge.to.x} ${edge.to.y}`;
  let x = edge.to.x;
  let y = edge.to.y;
  for (const v of edge.via) {
    d += ` ${curve(x, y, v.x1, v.y)} L ${v.x2} ${v.y}`;
    x = v.x2;
    y = v.y;
  }
  return `${d} ${curve(x, y, edge.from.x, edge.from.y)}`;
};

/** 図の中では型名を短くする（詳細はテーブルごとの一覧に載せる） */
const shortType = (type: string) =>
  type
    .replace("timestamp(3) with time zone", "timestamptz")
    .replace("integer", "int");
