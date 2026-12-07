/**
 * DB 設計ページ（/db）に載せるスキーマの情報を、PostgreSQL のシステムカタログから読み取る SQL。
 *
 * ER 図・制約・インデックスを手で書くと、スキーマを変えたときに古くなる。
 * ビルド時に実際の DB から読み取ることで、ページの内容が常に本番のスキーマと一致する。
 * この SQL 自体もページに載せる（どうやって作っているかを見せるため）。
 */

/** テーブルごとに、カラム・制約・インデックスを JSON にまとめて 1 行で返す */
export const tablesSql = `
WITH tables AS (
  -- public スキーマの通常のテーブル（Prisma の管理用テーブルは除く）
  SELECT c.oid, c.relname AS name
  FROM pg_class c
  WHERE c.relnamespace = 'public'::regnamespace
    AND c.relkind = 'r'
    AND c.relname <> '_prisma_migrations'
),
columns AS (
  SELECT a.attrelid AS table_oid,
         json_agg(json_build_object(
           'name', a.attname,
           'type', format_type(a.atttypid, a.atttypmod),
           'notNull', a.attnotnull,
           'default', pg_get_expr(d.adbin, d.adrelid)
         ) ORDER BY a.attnum) AS columns
  FROM pg_attribute a
  JOIN tables t ON t.oid = a.attrelid
  LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
  WHERE a.attnum > 0 AND NOT a.attisdropped
  GROUP BY a.attrelid
),
constraints AS (
  SELECT con.conrelid AS table_oid,
         json_agg(json_build_object(
           'name', con.conname,
           'type', con.contype,
           -- 制約の対象のカラム（定義の順）
           'columns', (
             SELECT json_agg(a.attname ORDER BY k.ord)
             FROM unnest(con.conkey) WITH ORDINALITY AS k(attnum, ord)
             JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = k.attnum
           ),
           -- 外部キーの参照先
           'refTable', ref.relname,
           'refColumns', (
             SELECT json_agg(a.attname ORDER BY k.ord)
             FROM unnest(con.confkey) WITH ORDINALITY AS k(attnum, ord)
             JOIN pg_attribute a ON a.attrelid = con.confrelid AND a.attnum = k.attnum
           ),
           'onDelete', CASE WHEN con.contype = 'f' THEN con.confdeltype END,
           'definition', pg_get_constraintdef(con.oid)
         ) ORDER BY con.contype, con.conname) AS constraints
  FROM pg_constraint con
  JOIN tables t ON t.oid = con.conrelid
  LEFT JOIN pg_class ref ON ref.oid = con.confrelid
  GROUP BY con.conrelid
),
indexes AS (
  SELECT i.indrelid AS table_oid,
         json_agg(json_build_object(
           'name', ic.relname,
           'primary', i.indisprimary,
           'unique', i.indisunique,
           'definition', pg_get_indexdef(i.indexrelid)
         ) ORDER BY i.indisprimary DESC, ic.relname) AS indexes
  FROM pg_index i
  JOIN tables t ON t.oid = i.indrelid
  JOIN pg_class ic ON ic.oid = i.indexrelid
  GROUP BY i.indrelid
)
SELECT t.name,
       c.columns,
       coalesce(con.constraints, '[]') AS constraints,
       coalesce(ix.indexes, '[]') AS indexes
FROM tables t
JOIN columns c ON c.table_oid = t.oid
LEFT JOIN constraints con ON con.table_oid = t.oid
LEFT JOIN indexes ix ON ix.table_oid = t.oid
ORDER BY t.name
`.trim();

/** enum 型と、その値（定義の順） */
export const enumsSql = `
SELECT t.typname AS name,
       json_agg(e.enumlabel ORDER BY e.enumsortorder) AS "values"
FROM pg_type t
JOIN pg_enum e ON e.enumtypid = t.oid
WHERE t.typnamespace = 'public'::regnamespace
GROUP BY t.typname
ORDER BY t.typname
`.trim();

/**
 * 適用済みのマイグレーション（Prisma が記録している履歴）。
 * 日時はタイムゾーン付きの ISO 8601 の文字列で返す（to_json）。timestamptz のまま返すと、
 * ドライバーによってはセッションのタイムゾーンの時刻が UTC として解釈され、日付がずれるため。
 */
export const migrationsSql = `
SELECT migration_name AS name, to_json(finished_at) #>> '{}' AS "finishedAt"
FROM _prisma_migrations
WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
ORDER BY migration_name
`.trim();

export type CatalogColumn = {
  name: string;
  type: string;
  notNull: boolean;
  default: string | null;
};

/** pg_constraint.contype：p 主キー、f 外部キー、u 一意、c CHECK、x 排他 */
export type ConstraintType = "p" | "f" | "u" | "c" | "x";

/** pg_constraint.confdeltype：a NO ACTION、r RESTRICT、c CASCADE、n SET NULL、d SET DEFAULT */
export type OnDelete = "a" | "r" | "c" | "n" | "d";

export type CatalogConstraint = {
  name: string;
  type: ConstraintType;
  columns: string[] | null;
  refTable: string | null;
  refColumns: string[] | null;
  onDelete: OnDelete | null;
  definition: string;
};

export type CatalogIndex = {
  name: string;
  primary: boolean;
  unique: boolean;
  definition: string;
};

export type CatalogTable = {
  name: string;
  columns: CatalogColumn[];
  constraints: CatalogConstraint[];
  indexes: CatalogIndex[];
};

export type CatalogEnum = { name: string; values: string[] };

export type CatalogMigration = { name: string; finishedAt: string };
