import { isExternalLink } from "@/lib/format";

/** 外部サイトへのリンクは新しいタブで開く */
export const externalProps = (href: string) =>
  isExternalLink(href) ? { target: "_blank", rel: "noopener noreferrer" } : {};

/**
 * ページ内の見出し付きのセクション（id はページ内リンクの移動先）。
 * scroll-mt は、上に固定したページ内の目次に見出しが隠れないようにするため。
 */
export const Section = ({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) => (
  <section id={id} className="flex scroll-mt-16 flex-col gap-4">
    <h2 className="text-xl font-semibold">{title}</h2>
    {children}
  </section>
);
