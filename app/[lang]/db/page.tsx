import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  enumsSql,
  migrationsSql,
  tablesSql,
  type CatalogTable,
} from "@/lib/db-design/catalog";
import { decisions, migrationNotes, tableNotes } from "@/lib/db-design/content";
import { layoutEr } from "@/lib/db-design/er-layout";
import {
  defaultLocale,
  isLocale,
  localePath,
  type Locale,
} from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { getDbDesign } from "@/lib/queries/db-design";
import { repositoryUrl } from "@/lib/site";
import { externalProps, Section } from "../_components/section";
import { ErDiagram } from "./er-diagram";

type Props = { params: Promise<{ lang: string }> };

// トップページと同じく、ビルド時に作り、1 日に 1 回作り直す
export const dynamic = "error";
export const revalidate = 86400;
export const dynamicParams = false;

const resolveLocale = async (params: Props["params"]): Promise<Locale> => {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
};

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const locale = await resolveLocale(params);
  const dict = dictionaries[locale].db;
  return {
    title: `${dict.title} | itofuki.dev`,
    description: dict.description,
    alternates: {
      canonical: localePath(locale, "/db"),
      languages: {
        ja: localePath("ja", "/db"),
        en: localePath("en", "/db"),
        "x-default": localePath(defaultLocale, "/db"),
      },
    },
  };
};

/** インデックスの定義から、スキーマ名（public.）を省く */
const withoutSchema = (definition: string) =>
  definition.replaceAll("public.", "");

const migrationSqlUrl = (name: string) =>
  `${repositoryUrl}/blob/main/prisma/migrations/${name}/migration.sql`;

const dateFormat: Record<Locale, Intl.DateTimeFormatOptions> = {
  ja: {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Tokyo",
  },
  en: {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "Asia/Tokyo",
  },
};

const Code = ({ children }: { children: React.ReactNode }) => (
  <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[0.85em] break-all dark:bg-zinc-900">
    {children}
  </code>
);

const SqlBlock = ({ sql }: { sql: string }) => (
  <pre className="overflow-x-auto rounded-lg bg-zinc-100 p-4 font-mono text-xs leading-6 dark:bg-zinc-900">
    {sql}
  </pre>
);

export default async function DbDesignPage({ params }: Props) {
  const locale = await resolveLocale(params);
  const dict = dictionaries[locale];
  const t = dict.db;
  const otherLocale: Locale = locale === "ja" ? "en" : "ja";

  const { tables, enums, migrations } = await getDbDesign();
  const layout = layoutEr(tables);

  return (
    <div className="flex min-h-screen justify-center bg-zinc-50 dark:bg-black">
      <main
        id="main"
        className="flex w-full max-w-5xl flex-col gap-16 bg-white px-6 py-16 sm:px-16 sm:py-20 dark:bg-black"
      >
        <header className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4 text-sm">
            <a
              href={localePath(locale)}
              className="py-1 text-sky-700 underline underline-offset-4 hover:text-sky-900 dark:text-sky-400 dark:hover:text-sky-300"
            >
              ← {t.back}
            </a>
            <a
              href={localePath(otherLocale, "/db")}
              hrefLang={otherLocale}
              lang={otherLocale}
              className="py-1 text-zinc-500 underline underline-offset-4 hover:text-zinc-800 dark:hover:text-zinc-200"
            >
              {dict.nav.switchLanguage}
            </a>
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t.title}
          </h1>
          <p className="leading-8 text-zinc-700 dark:text-zinc-300">{t.lead}</p>
          <nav className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {(
              [
                ["er", t.sections.er],
                ["decisions", t.sections.decisions],
                ["tables", t.sections.tables],
                ["migrations", t.sections.migrations],
                ["query", t.sections.query],
              ] as const
            ).map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="py-1 text-zinc-600 underline underline-offset-4 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                {label}
              </a>
            ))}
          </nav>
        </header>

        <Section id="er" title={t.sections.er}>
          <p className="text-sm leading-7 text-zinc-600 dark:text-zinc-400">
            {t.erNote}
          </p>
          <p className="text-xs text-zinc-500 sm:hidden">{t.scrollHint}</p>
          <div className="overflow-x-auto rounded-xl border border-black/10 bg-zinc-50 p-2 dark:border-white/15 dark:bg-zinc-950">
            <ErDiagram layout={layout} title={t.sections.er} />
          </div>
        </Section>

        <Section id="decisions" title={t.sections.decisions}>
          <div className="flex flex-col gap-8">
            {decisions.map((decision) => (
              <div key={decision.id} className="flex flex-col gap-3">
                <h3 className="font-semibold">{decision.title[locale]}</h3>
                {decision.body.map((paragraph) => (
                  <p
                    key={paragraph.ja}
                    className="leading-8 text-zinc-700 dark:text-zinc-300"
                  >
                    {paragraph[locale]}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </Section>

        <Section id="tables" title={t.sections.tables}>
          <div className="flex flex-col gap-6">
            {tables.map((table) => (
              <TableCard key={table.name} table={table} locale={locale} />
            ))}
          </div>
          <h3 className="mt-4 font-semibold">{t.sections.enums}</h3>
          <ul className="flex flex-col gap-2 text-sm">
            {enums.map((e) => (
              <li key={e.name} className="flex flex-wrap items-baseline gap-2">
                <Code>{e.name}</Code>
                <span className="font-mono text-zinc-600 dark:text-zinc-400">
                  {e.values.join(" | ")}
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="migrations" title={t.sections.migrations}>
          <ol className="flex flex-col gap-5 border-l border-black/10 pl-6 dark:border-white/15">
            {migrations.map((migration) => (
              <li key={migration.name} className="flex flex-col gap-1">
                <span className="text-sm text-zinc-500">
                  {t.appliedAt}{" "}
                  {new Intl.DateTimeFormat(locale, dateFormat[locale]).format(
                    new Date(migration.finishedAt),
                  )}
                </span>
                <span className="font-mono text-sm font-medium break-all">
                  {migration.name}
                </span>
                <p className="text-sm leading-7 text-zinc-700 dark:text-zinc-300">
                  {migrationNotes[migration.name]?.[locale]}
                </p>
                <a
                  href={migrationSqlUrl(migration.name)}
                  className="self-start py-1 text-sm text-sky-700 underline underline-offset-4 hover:text-sky-900 dark:text-sky-400 dark:hover:text-sky-300"
                  {...externalProps(migrationSqlUrl(migration.name))}
                >
                  {t.viewSql} →
                </a>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="query" title={t.sections.query}>
          <SqlBlock sql={tablesSql} />
          <SqlBlock sql={enumsSql} />
          <SqlBlock sql={migrationsSql} />
        </Section>
      </main>
    </div>
  );
}

function TableCard({ table, locale }: { table: CatalogTable; locale: Locale }) {
  const t = dictionaries[locale].db;
  return (
    <article
      id={`table-${table.name}`}
      className="flex scroll-mt-8 flex-col gap-4 rounded-xl border border-black/10 p-5 dark:border-white/15"
    >
      <div className="flex flex-col gap-2">
        <h3 className="font-mono font-semibold">{table.name}</h3>
        <p className="text-sm leading-7 text-zinc-700 dark:text-zinc-300">
          {tableNotes[table.name]?.[locale]}
        </p>
      </div>

      {/* 詳細は長いので、開いたときだけ表示する（概要は ER 図で見られる） */}
      <details className="group flex flex-col gap-4">
        <summary className="cursor-pointer py-1 text-sm text-sky-700 underline-offset-4 hover:underline dark:text-sky-400">
          {t.showDetails(
            table.columns.length,
            table.constraints.length,
            table.indexes.length,
          )}
        </summary>
        <div className="mt-4 flex flex-col gap-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-zinc-500">
                <tr>
                  <th className="py-1 pr-4 font-medium">{t.columns.name}</th>
                  <th className="py-1 pr-4 font-medium">{t.columns.type}</th>
                  <th className="py-1 pr-4 font-medium">
                    {t.columns.nullable}
                  </th>
                  <th className="py-1 font-medium">{t.columns.default}</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs">
                {table.columns.map((column) => (
                  <tr
                    key={column.name}
                    className="border-t border-black/5 dark:border-white/10"
                  >
                    <td className="py-1.5 pr-4">{column.name}</td>
                    <td className="py-1.5 pr-4 text-zinc-600 dark:text-zinc-400">
                      {column.type}
                    </td>
                    <td className="py-1.5 pr-4 text-zinc-600 dark:text-zinc-400">
                      {column.notNull ? "NOT NULL" : "NULL"}
                    </td>
                    <td className="py-1.5 text-zinc-600 dark:text-zinc-400">
                      {column.default ?? ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-medium text-zinc-500">
              {t.constraints}
            </h4>
            <ul className="flex flex-col gap-2 text-sm">
              {table.constraints.map((constraint) => (
                <li key={constraint.name} className="flex flex-col gap-1">
                  <span className="flex flex-wrap items-baseline gap-2">
                    <span className="rounded bg-sky-50 px-1.5 py-0.5 text-xs text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                      {t.constraintType[constraint.type]}
                    </span>
                    <span className="font-mono text-xs break-all">
                      {constraint.name}
                    </span>
                    {constraint.onDelete && (
                      <span className="text-xs text-zinc-500">
                        ON DELETE {t.onDelete[constraint.onDelete]}
                      </span>
                    )}
                  </span>
                  <Code>{constraint.definition}</Code>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-medium text-zinc-500">{t.indexes}</h4>
            <ul className="flex flex-col gap-1 text-sm">
              {table.indexes.map((index) => (
                <li key={index.name}>
                  <Code>{withoutSchema(index.definition)}</Code>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </details>
    </article>
  );
}
