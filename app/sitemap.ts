import type { MetadataRoute } from "next";
import { localePath, locales } from "@/lib/i18n/config";
import { siteUrl } from "@/lib/site";

/**
 * /sitemap.xml：各言語のページと、言語どうしの対応（hreflang）を検索エンジンに伝える。
 * ページは今のところトップページだけ。
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => new URL(path, siteUrl).toString();
  const languages = Object.fromEntries(
    locales.map((locale) => [locale, url(localePath(locale))]),
  );
  return locales.map((locale) => ({
    url: url(localePath(locale)),
    alternates: { languages },
  }));
}
