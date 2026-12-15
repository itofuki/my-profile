import "server-only";
import { cache } from "react";
import type { Locale } from "@/lib/i18n/config";
import { pickTranslation, translationLocales } from "@/lib/i18n/translation";
import { getPrisma } from "@/lib/prisma";

/** 翻訳を取得する条件：指定した言語と、フォールバック先の日本語だけ */
const translationsOf = (locale: Locale) => ({
  where: { locale: { in: translationLocales(locale) } },
});

/** 翻訳を選び、元の行と合わせる。翻訳が 1 つもない行は表示しない */
const withTranslation = <
  Row extends { translations: readonly { locale: Locale }[] },
>(
  rows: readonly Row[],
  locale: Locale,
) =>
  rows.flatMap(({ translations, ...row }) => {
    const t = pickTranslation<Row["translations"][number]>(
      translations,
      locale,
    );
    return t ? [{ ...row, t }] : [];
  });

/**
 * トップページに表示する内容を、指定した言語で取得する。
 * 互いに依存しない 7 つのクエリなので並列に実行する。
 * cache で包み、1 回のリクエスト中に同じ言語で何度呼んでも DB へのクエリは 1 回にする
 * （generateMetadata と本文の両方から呼ばれるため）。
 */
export const getProfilePage = cache(async (locale: Locale) => {
  const prisma = getPrisma();
  const translations = translationsOf(locale);

  const [
    profile,
    highlights,
    links,
    skillCategories,
    projects,
    careers,
    certifications,
  ] = await Promise.all([
    prisma.profile.findUnique({
      where: { id: 1 },
      include: { translations },
    }),
    prisma.highlight.findMany({
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      include: { translations },
    }),
    prisma.socialLink.findMany({
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    }),
    prisma.skillCategory.findMany({
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      include: {
        translations,
        skills: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
      },
    }),
    prisma.project.findMany({
      orderBy: [{ sortOrder: "asc" }, { startedOn: "desc" }],
      // expand の間は、追加したばかりのカラムを読まない（#62）。
      // プレビューは本番 DB を共有していてマイグレーションを実行しないので、
      // 本番に出るまでは icon_path がなく、読むとビルドが失敗する。画面で使う PR で外す。
      omit: { iconPath: true },
      include: {
        translations,
        // スキルの一覧と同じ順（分類の順 → 分類の中の順）で並べる
        skills: {
          include: { skill: true },
          orderBy: [
            { skill: { category: { sortOrder: "asc" } } },
            { skill: { sortOrder: "asc" } },
          ],
        },
      },
    }),
    prisma.career.findMany({
      orderBy: [{ startDate: "desc" }, { id: "desc" }],
      include: { translations },
    }),
    prisma.certification.findMany({
      orderBy: [{ acquiredOn: "desc" }, { id: "desc" }],
      include: { translations },
    }),
  ]);

  const profileTranslation = profile
    ? pickTranslation(profile.translations, locale)
    : undefined;

  return {
    profile: profileTranslation ?? null,
    highlights: withTranslation(highlights, locale),
    links,
    // スキルが 1 つもないカテゴリは表示しない
    skillCategories: withTranslation(skillCategories, locale).filter(
      (c) => c.skills.length > 0,
    ),
    projects: withTranslation(projects, locale).map(
      ({ skills, ...project }) => ({
        ...project,
        skills: skills.map(({ skill }) => skill),
      }),
    ),
    careers: withTranslation(careers, locale),
    certifications: withTranslation(certifications, locale),
  };
});

export type ProfilePageData = Awaited<ReturnType<typeof getProfilePage>>;
