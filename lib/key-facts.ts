/**
 * 最初の画面に出す要点（卒業見込み・資格・公開中の制作物の数）を、DB の内容から作る。
 * 手で書くと、資格や制作物を追加したときに古くなるため。
 */
type CareerLike = { kind: string; endDate: Date | null };
type CertificationLike = { acquiredOn: Date; t: { name: string } };
type ProjectLike = { url: string | null };

export type KeyFacts = {
  /** 卒業予定の日。卒業済み・在学期間が未定なら null */
  graduation: Date | null;
  /** 最も新しく取得した資格の名前。資格がなければ null */
  latestCertification: string | null;
  /** 公開されている（URL がある）制作物の数 */
  publishedProjects: number;
};

export const keyFacts = (
  {
    careers,
    certifications,
    projects,
  }: {
    careers: readonly CareerLike[];
    certifications: readonly CertificationLike[];
    projects: readonly ProjectLike[];
  },
  now: Date = new Date(),
): KeyFacts => {
  // 学歴は期間が重ならない（排他制約）ので、終了日が未来の学歴は 1 つまで
  const graduation =
    careers.find(
      (c) =>
        c.kind === "EDUCATION" &&
        c.endDate !== null &&
        c.endDate.getTime() > now.getTime(),
    )?.endDate ?? null;
  const latest = [...certifications].sort(
    (a, b) => b.acquiredOn.getTime() - a.acquiredOn.getTime(),
  )[0];
  return {
    graduation,
    latestCertification: latest?.t.name ?? null,
    publishedProjects: projects.filter((p) => p.url !== null).length,
  };
};
