import "server-only";
import { cache } from "react";
import { getPrisma } from "@/lib/prisma";

/**
 * トップページに表示する内容を取得する。
 * 互いに依存しない 6 つのクエリなので並列に実行する。
 * cache で包み、1 回のリクエスト中に何度呼んでも DB へのクエリは 1 回にする
 * （generateMetadata と本文の両方から呼ばれるため）。
 */
export const getProfilePage = cache(async () => {
  const prisma = getPrisma();
  const [profile, highlights, links, skillCategories, projects, careers] =
    await Promise.all([
      prisma.profile.findUnique({ where: { id: 1 } }),
      prisma.highlight.findMany({
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      }),
      prisma.socialLink.findMany({
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      }),
      prisma.skillCategory.findMany({
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        include: {
          skills: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
        },
      }),
      prisma.project.findMany({
        orderBy: [{ sortOrder: "asc" }, { startedOn: "desc" }],
        include: {
          skills: {
            include: { skill: true },
            orderBy: { skill: { sortOrder: "asc" } },
          },
        },
      }),
      prisma.career.findMany({
        orderBy: [{ startDate: "desc" }, { id: "desc" }],
      }),
    ]);

  return {
    profile,
    highlights,
    links,
    // スキルが 1 つもないカテゴリは表示しない
    skillCategories: skillCategories.filter((c) => c.skills.length > 0),
    projects: projects.map(({ skills, ...project }) => ({
      ...project,
      skills: skills.map(({ skill }) => skill),
    })),
    careers,
  };
});

export type ProfilePageData = Awaited<ReturnType<typeof getProfilePage>>;
