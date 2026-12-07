import type { MetadataRoute } from "next";
import { localePath, locales } from "@/lib/i18n/config";
import { siteUrl } from "@/lib/site";

/** サイトのページ（言語を付ける前のパス） */
const pages = ["/", "/db"];

/**
 * /sitemap.xml：各言語のページと、言語どうしの対応（hreflang）を検索エンジンに伝える。
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => new URL(path, siteUrl).toString();
  return pages.flatMap((page) => {
    const languages = Object.fromEntries(
      locales.map((locale) => [locale, url(localePath(locale, page))]),
    );
    return locales.map((locale) => ({
      url: url(localePath(locale, page)),
      alternates: { languages },
    }));
  });
}
