import type { Metadata } from "next";
import { connection } from "next/server";
import {
  careerKindLabel,
  formatPeriod,
  isExternalLink,
  skillLevelLabel,
} from "@/lib/format";
import { getProfilePage } from "@/lib/queries/profile-page";
import { repositoryUrl } from "@/lib/site";

const externalProps = (href: string) =>
  isExternalLink(href) ? { target: "_blank", rel: "noopener noreferrer" } : {};

const Section = ({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) => (
  <section id={id} className="flex scroll-mt-8 flex-col gap-4">
    <h2 className="text-xl font-semibold">{title}</h2>
    {children}
  </section>
);

export const generateMetadata = async (): Promise<Metadata> => {
  await connection();
  const { profile } = await getProfilePage();
  if (!profile) return {};
  return {
    title: `${profile.name} | Profile`,
    description: `${profile.name}（${profile.headline}）のプロフィール`,
  };
};

export default async function Home() {
  // リクエストごとに DB から取得する（ビルド時に DB へ接続しない）
  await connection();
  const { profile, highlights, links, skillCategories, projects, careers } =
    await getProfilePage();

  if (!profile) {
    return (
      <main className="mx-auto max-w-3xl px-8 py-24">
        <p>
          プロフィールが登録されていません。<code>npm run db:seed</code>{" "}
          を実行してください。
        </p>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen justify-center bg-zinc-50 dark:bg-black">
      <main className="flex w-full max-w-3xl flex-col gap-16 bg-white px-8 py-20 sm:px-16 dark:bg-black">
        {/* 最初の画面：誰で、何が強みかを一目で伝える */}
        <header className="flex flex-col gap-5">
          <p className="font-mono text-sm text-sky-700 dark:text-sky-400">
            {profile.name}
          </p>
          <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
            {profile.headline}
          </h1>
          {profile.location && (
            <p className="text-sm text-zinc-500">{profile.location}</p>
          )}
          <nav className="flex flex-wrap gap-3 text-sm font-medium">
            {highlights.length > 0 && (
              <a
                href="#strengths"
                className="rounded-full bg-zinc-900 px-5 py-2.5 text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
              >
                強みを見る
              </a>
            )}
            {links.map((link) => (
              <a
                key={link.id}
                href={link.url}
                className="rounded-full border border-black/10 px-5 py-2.5 transition-colors hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
                {...externalProps(link.url)}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </header>

        {highlights.length > 0 && (
          <Section id="strengths" title="強み">
            <ul className="grid gap-4">
              {highlights.map((highlight) => (
                <li
                  key={highlight.id}
                  className="flex flex-col gap-2 rounded-xl border border-black/10 p-5 dark:border-white/15"
                >
                  <h3 className="font-semibold">{highlight.title}</h3>
                  <p className="text-sm leading-7 text-zinc-700 dark:text-zinc-300">
                    {highlight.body}
                  </p>
                  {highlight.linkUrl && highlight.linkLabel && (
                    <a
                      href={highlight.linkUrl}
                      className="self-start text-sm font-medium text-sky-700 underline underline-offset-4 hover:text-sky-900 dark:text-sky-400 dark:hover:text-sky-300"
                      {...externalProps(highlight.linkUrl)}
                    >
                      {highlight.linkLabel} →
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section id="about" title="About">
          <p className="leading-8 whitespace-pre-line text-zinc-700 dark:text-zinc-300">
            {profile.summary}
          </p>
        </Section>

        {skillCategories.length > 0 && (
          <Section id="skills" title="Skills">
            <div className="flex flex-col gap-5">
              {skillCategories.map((category) => (
                <div key={category.id} className="flex flex-col gap-2">
                  <h3 className="text-sm font-medium text-zinc-500">
                    {category.name}
                  </h3>
                  <ul className="flex flex-wrap gap-2">
                    {category.skills.map((skill) => (
                      <li
                        key={skill.id}
                        className="rounded-full border border-black/10 px-3 py-1 text-sm dark:border-white/15"
                      >
                        {skill.name}
                        <span className="ml-2 text-xs text-zinc-500">
                          {skillLevelLabel[skill.level]}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Section>
        )}

        {projects.length > 0 && (
          <Section id="projects" title="Projects">
            <ul className="flex flex-col gap-6">
              {projects.map((project) => (
                <li key={project.id} className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-lg font-semibold">{project.title}</h3>
                    <span className="text-sm text-zinc-500">
                      {formatPeriod(project.startedOn, project.endedOn)}
                    </span>
                  </div>
                  <p className="text-zinc-700 dark:text-zinc-300">
                    {project.summary}
                  </p>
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
                  <div className="flex gap-4 text-sm">
                    {project.url && (
                      <a
                        href={project.url}
                        className="underline underline-offset-4"
                        {...externalProps(project.url)}
                      >
                        サイト
                      </a>
                    )}
                    {project.repoUrl && (
                      <a
                        href={project.repoUrl}
                        className="underline underline-offset-4"
                        {...externalProps(project.repoUrl)}
                      >
                        リポジトリ
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {careers.length > 0 && (
          <Section id="career" title="Career">
            <ol className="flex flex-col gap-4 border-l border-black/10 pl-6 dark:border-white/15">
              {careers.map((career) => (
                <li key={career.id} className="flex flex-col gap-1">
                  <span className="text-sm text-zinc-500">
                    {formatPeriod(career.startDate, career.endDate)}・
                    {careerKindLabel[career.kind]}
                  </span>
                  <span className="font-medium">
                    {career.organization}
                    <span className="ml-2 font-normal text-zinc-600 dark:text-zinc-400">
                      {career.title}
                    </span>
                  </span>
                  {career.description && (
                    <p className="text-sm text-zinc-700 dark:text-zinc-300">
                      {career.description}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </Section>
        )}

        {/* このサイト自体が DB スキルの証拠であることを伝える */}
        <footer className="flex flex-col gap-2 border-t border-black/10 pt-8 text-sm text-zinc-500 dark:border-white/15">
          <p>
            このページの内容はすべて PostgreSQL
            から取得しています。データの整合性は、アプリではなく DB
            の制約で守っています。
          </p>
          <a
            href={repositoryUrl}
            className="self-start underline underline-offset-4 hover:text-zinc-700 dark:hover:text-zinc-300"
            {...externalProps(repositoryUrl)}
          >
            このサイトのソースコード（スキーマ・マイグレーション・テスト）
          </a>
        </footer>
      </main>
    </div>
  );
}
