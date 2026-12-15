import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  formatPeriod,
  formatYearMonth,
  isChromeWebStore,
  toSitePath,
} from "@/lib/format";
import {
  defaultLocale,
  isLocale,
  localePath,
  locales,
  type Locale,
} from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { keyFacts } from "@/lib/key-facts";
import { getProfilePage } from "@/lib/queries/profile-page";
import { repositoryUrl, siteUrl } from "@/lib/site";
import { externalProps, Section } from "./_components/section";

type Props = { params: Promise<{ lang: string }> };

/**
 * ページはビルド時に DB から取得して HTML を作る（静的生成）。
 * 内容が変わるのはデプロイ時の seed だけなので、リクエストごとに DB へ問い合わせる必要がない。
 * 表示に DB が関わらないので、DB の停止・起動（コールドスタート）で表示が遅くならない（#28）。
 * "error" にしておくと、うっかりリクエストごとの処理（cookies など）を使ったときにビルドが失敗して気づける。
 */
export const dynamic = "error";

/**
 * 1 日に 1 回、裏側で作り直す（ISR）。作り直している間も、訪問者には作成済みの HTML を返すので待たせない。
 * 「卒業見込み」のように今日の日付で変わる表示が、デプロイがなくても古くならないようにするため。
 */
export const revalidate = 86400;

const resolveLocale = async (params: Props["params"]): Promise<Locale> => {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
};

// OGP の言語の書き方（言語_地域）
const ogLocale: Record<Locale, string> = { ja: "ja_JP", en: "en_US" };

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const locale = await resolveLocale(params);
  const { profile } = await getProfilePage(locale);
  if (!profile) return {};
  const title = `${profile.name} | Profile`;
  const description = dictionaries[locale].meta.description(
    profile.name,
    profile.headline,
  );
  return {
    title,
    description,
    // SNS や Slack でリンクを共有したときの表示。画像は同じフォルダの opengraph-image.tsx
    openGraph: {
      type: "profile",
      title,
      description,
      url: localePath(locale),
      siteName: new URL(siteUrl).host,
      locale: ogLocale[locale],
      alternateLocale: locales
        .filter((l) => l !== locale)
        .map((l) => ogLocale[l]),
    },
    twitter: { card: "summary_large_image", title, description },
    alternates: {
      canonical: localePath(locale),
      // 検索エンジンに、日本語版と英語版が同じ内容の別言語版であることを伝える
      languages: {
        ja: localePath("ja"),
        en: localePath("en"),
        "x-default": localePath(defaultLocale),
      },
    },
  };
};

export default async function Home({ params }: Props) {
  const locale = await resolveLocale(params);
  const dict = dictionaries[locale];
  const otherLocale: Locale = locale === "ja" ? "en" : "ja";

  const {
    profile,
    highlights,
    links,
    skillCategories,
    projects,
    careers,
    certifications,
  } = await getProfilePage(locale);

  if (!profile) {
    return (
      <main className="mx-auto max-w-3xl px-8 py-24">
        <p>{dict.empty}</p>
      </main>
    );
  }

  const facts = keyFacts({ careers, certifications, projects });
  // 値のある要点だけを出す
  const factItems = [
    facts.graduation && {
      label: dict.facts.graduation,
      value: formatYearMonth(facts.graduation, locale),
    },
    facts.latestCertification && {
      label: dict.facts.certification,
      value: facts.latestCertification,
    },
    facts.publishedProjects > 0 && {
      label: dict.facts.published,
      value: dict.facts.publishedCount(facts.publishedProjects),
    },
  ].filter((item) => !!item);

  // セクションの並び（ページ内の目次もこの順）。
  // 読む人が知りたい順に、人となり → 強み → その根拠（制作物・経歴・資格）→ スキルの一覧とする
  const sections = [
    { id: "about", title: dict.sections.about, show: true },
    {
      id: "strengths",
      title: dict.sections.strengths,
      show: highlights.length > 0,
    },
    {
      id: "projects",
      title: dict.sections.projects,
      show: projects.length > 0,
    },
    {
      id: "career",
      title: dict.sections.career,
      show: careers.length > 0 || certifications.length > 0,
    },
    {
      id: "skills",
      title: dict.sections.skills,
      show: skillCategories.length > 0,
    },
  ].filter((section) => section.show);

  const pillClass =
    "rounded-full border border-black/10 px-5 py-2.5 transition-colors hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10";
  const smallPillClass =
    "rounded-full border border-black/10 px-3 py-1 transition-colors hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10";

  return (
    <div className="flex min-h-screen justify-center bg-zinc-50 dark:bg-black">
      <main
        id="main"
        className="flex w-full max-w-3xl flex-col gap-16 bg-white px-6 py-16 sm:px-16 sm:py-20 dark:bg-black"
      >
        {/* 最初の画面：誰で、何が強みかを一目で伝える */}
        <header className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4">
            <p className="font-mono text-sm text-sky-700 dark:text-sky-400">
              {profile.name}
            </p>
            <a
              href={localePath(otherLocale)}
              hrefLang={otherLocale}
              lang={otherLocale}
              className="py-1 text-sm text-zinc-500 underline underline-offset-4 hover:text-zinc-800 dark:hover:text-zinc-200"
            >
              {dict.nav.switchLanguage}
            </a>
          </div>
          <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl">
            {profile.headline}
          </h1>
          {profile.location && (
            <p className="text-sm text-zinc-500">{profile.location}</p>
          )}
          {/* 要点：強みのカードを読む前に、卒業年・資格・制作物がわかるようにする */}
          {factItems.length > 0 && (
            <dl className="grid gap-2 sm:grid-cols-3 sm:gap-3">
              {factItems.map(({ label, value }) => (
                <div
                  key={label}
                  className="flex flex-col gap-0.5 rounded-lg bg-zinc-100 px-4 py-2.5 sm:gap-1 sm:py-3 dark:bg-zinc-900"
                >
                  <dt className="text-xs text-zinc-600 dark:text-zinc-400">
                    {label}
                  </dt>
                  <dd className="text-sm font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <nav
            aria-label={dict.nav.linksLabel}
            className="flex flex-wrap gap-3 text-sm font-medium"
          >
            {/* 最初に強みの全体を見てもらい、DB 設計はその根拠の 1 つとして続ける */}
            {highlights.length > 0 && (
              <a
                href="#strengths"
                className="rounded-full bg-sky-700 px-5 py-2.5 text-white transition-colors hover:bg-sky-800 dark:bg-sky-500 dark:text-zinc-950 dark:hover:bg-sky-400"
              >
                {dict.nav.strengths} ↓
              </a>
            )}
            <a href={localePath(locale, "/db")} className={pillClass}>
              {dict.nav.dbDesign}
            </a>
            {links.map((link) => (
              <a
                key={link.id}
                href={link.url}
                className={pillClass}
                {...externalProps(link.url)}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </header>

        {/*
          ページ内の目次。スクロールしても上に残る。
          スマホでは横に並べきれないので、折り返さずに横へスクロールさせる。
        */}
        <nav
          aria-label={dict.nav.tocLabel}
          className="sticky top-0 z-10 -mx-6 -my-8 border-b border-black/10 bg-white/90 px-6 backdrop-blur sm:-mx-16 sm:px-16 dark:border-white/15 dark:bg-black/85"
        >
          <ul className="flex gap-1 overflow-x-auto py-2 text-sm whitespace-nowrap">
            {sections.map(({ id, title }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="block rounded-md px-3 py-1.5 text-zinc-600 transition-colors hover:bg-black/5 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100"
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <Section id="about" title={dict.sections.about}>
          {/* 空行で区切った段落を、それぞれ <p> にする（空行のままだと段落の間が空きすぎる） */}
          <div className="flex flex-col gap-4 leading-8 text-zinc-700 dark:text-zinc-300">
            {profile.summary.split(/\n\s*\n/).map((paragraph, i) => (
              <p key={i} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </div>
        </Section>

        {highlights.length > 0 && (
          <Section id="strengths" title={dict.sections.strengths}>
            <ul className="grid gap-4">
              {highlights.map(({ id, t }) => (
                <li
                  key={id}
                  className="flex flex-col gap-2 rounded-xl border border-l-4 border-black/10 border-l-sky-700 p-4 sm:p-5 dark:border-white/15 dark:border-l-sky-400"
                >
                  <h3 className="font-semibold">{t.title}</h3>
                  <p className="text-sm leading-7 text-zinc-700 dark:text-zinc-300">
                    {t.body}
                  </p>
                  {t.linkUrl && t.linkLabel && (
                    <a
                      href={toSitePath(t.linkUrl)}
                      className="self-start py-1 text-sm font-medium text-sky-700 underline underline-offset-4 hover:text-sky-900 dark:text-sky-400 dark:hover:text-sky-300"
                      {...externalProps(t.linkUrl)}
                    >
                      {t.linkLabel} →
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {projects.length > 0 && (
          <Section id="projects" title={dict.sections.projects}>
            <ul className="flex flex-col gap-4">
              {projects.map((project) => (
                <li
                  key={project.id}
                  className="flex flex-col gap-3 rounded-xl border border-black/10 p-4 sm:p-5 dark:border-white/15"
                >
                  <div className="flex items-start gap-4">
                    {/* アイコンは見出しの飾りなので、読み上げない（alt=""） */}
                    {project.iconPath && (
                      <Image
                        src={project.iconPath}
                        alt=""
                        width={48}
                        height={48}
                        className="size-12 shrink-0 rounded-xl object-contain"
                      />
                    )}
                    <div className="flex flex-col gap-1">
                      <h3 className="text-lg font-semibold">
                        {project.t.title}
                      </h3>
                      <span className="text-sm text-zinc-500">
                        {formatPeriod(
                          project.startedOn,
                          project.endedOn,
                          locale,
                        )}
                      </span>
                    </div>
                  </div>
                  <p className="text-zinc-700 dark:text-zinc-300">
                    {project.t.summary}
                  </p>
                  {project.t.description && (
                    <p className="text-sm leading-7 whitespace-pre-line text-zinc-600 dark:text-zinc-400">
                      {project.t.description}
                    </p>
                  )}
                  {project.skills.length > 0 && (
                    <ul className="flex flex-wrap gap-2">
                      {project.skills.map((skill) => (
                        <li
                          key={skill.id}
                          className="rounded bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-900"
                        >
                          {skill.name}
                        </li>
                      ))}
                    </ul>
                  )}
                  {(project.url || project.repoUrl) && (
                    <div className="flex flex-wrap gap-2 text-sm">
                      {project.url && (
                        <a
                          href={toSitePath(project.url)}
                          className={smallPillClass}
                          {...externalProps(project.url)}
                        >
                          {isChromeWebStore(project.url)
                            ? dict.project.chromeWebStore
                            : dict.project.site}
                        </a>
                      )}
                      {project.repoUrl && (
                        <a
                          href={project.repoUrl}
                          className={smallPillClass}
                          {...externalProps(project.repoUrl)}
                        >
                          {dict.project.repository}
                        </a>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {(careers.length > 0 || certifications.length > 0) && (
          <Section id="career" title={dict.sections.career}>
            {careers.length > 0 && (
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-medium text-zinc-500">
                  {dict.career.history}
                </h3>
                {/* 縦の線と点で時系列を表す */}
                <ol className="ml-1 flex flex-col gap-6 border-l-2 border-black/10 pl-6 dark:border-white/15">
                  {careers.map((career) => (
                    <li
                      key={career.id}
                      className="relative flex flex-col gap-1"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 -left-[31px] size-3 rounded-full border-2 border-white bg-sky-700 dark:border-black dark:bg-sky-400"
                      />
                      <span className="text-sm text-zinc-500">
                        {formatPeriod(career.startDate, career.endDate, locale)}
                        {dict.period.kindSeparator}
                        {dict.careerKind[career.kind]}
                      </span>
                      <span className="font-medium">
                        {career.t.organization}
                      </span>
                      <span className="text-sm text-zinc-600 dark:text-zinc-400">
                        {career.t.title}
                      </span>
                      {career.t.description && (
                        <p className="mt-1 text-sm leading-7 text-zinc-700 dark:text-zinc-300">
                          {career.t.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {certifications.length > 0 && (
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-medium text-zinc-500">
                  {dict.career.certifications}
                </h3>
                <ul className="flex flex-col gap-2">
                  {certifications.map((certification) => (
                    <li
                      key={certification.id}
                      className="flex flex-wrap items-baseline gap-x-3 rounded-lg bg-zinc-100 px-4 py-2.5 dark:bg-zinc-900"
                    >
                      {/* 灰色の背景の上なので、zinc-500 ではコントラストが足りない */}
                      <span className="text-sm text-zinc-600 dark:text-zinc-400">
                        {formatYearMonth(certification.acquiredOn, locale)}
                      </span>
                      <span className="font-medium">
                        {certification.t.name}
                      </span>
                      <span className="text-sm text-zinc-600 dark:text-zinc-400">
                        {dict.career.passed}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Section>
        )}

        {skillCategories.length > 0 && (
          <Section id="skills" title={dict.sections.skills}>
            <div className="flex flex-col gap-5">
              {skillCategories.map((category) => (
                <div key={category.id} className="flex flex-col gap-2">
                  <h3 className="text-sm font-medium text-zinc-500">
                    {category.t.name}
                  </h3>
                  <ul className="flex flex-wrap gap-2">
                    {category.skills.map((skill) => (
                      <li
                        key={skill.id}
                        className="rounded-full border border-black/10 px-3 py-1 text-sm dark:border-white/15"
                      >
                        {skill.name}
                        <span className="ml-2 text-xs text-zinc-500">
                          {dict.skillLevel[skill.level]}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* このサイト自体が DB スキルの証拠であることを伝える */}
        <footer className="flex flex-col gap-2 border-t border-black/10 pt-8 text-sm text-zinc-500 dark:border-white/15">
          <p>{dict.footer.poweredBy}</p>
          <a
            href={localePath(locale, "/db")}
            className="self-start py-1 underline underline-offset-4 hover:text-zinc-700 dark:hover:text-zinc-300"
          >
            {dict.nav.dbDesign}
          </a>
          <a
            href={repositoryUrl}
            className="self-start py-1 underline underline-offset-4 hover:text-zinc-700 dark:hover:text-zinc-300"
            {...externalProps(repositoryUrl)}
          >
            {dict.footer.source}
          </a>
        </footer>
      </main>
    </div>
  );
}
