// プロフィールの表示内容。ここを書き換えるとトップページに反映される。
// TODO: 自分の情報に書き換える

export type Link = { label: string; href: string };

export type Profile = {
  name: string;
  title: string;
  bio: string;
  skills: string[];
  links: Link[];
};

export const profile: Profile = {
  name: "Your Name",
  title: "Web Developer",
  bio: "ここに自己紹介を書きます。",
  skills: ["TypeScript", "React", "Next.js", "PostgreSQL", "Prisma"],
  links: [{ label: "GitHub", href: "https://github.com/" }],
};

/** 外部リンク（http/https）かどうか */
export const isExternalLink = (href: string): boolean =>
  /^https?:\/\//.test(href);
