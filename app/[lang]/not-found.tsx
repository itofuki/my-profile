"use client";

import { useParams } from "next/navigation";
import { defaultLocale, isLocale, localePath } from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { siteUrl } from "@/lib/site";

const host = new URL(siteUrl).host;

/**
 * 存在しない URL のページ（404）。URL の言語に合わせて表示する。
 * not-found は params を受け取れないので、クライアント側で URL から言語を読む。
 */
export default function NotFound() {
  const { lang } = useParams<{ lang?: string }>();
  const locale = lang && isLocale(lang) ? lang : defaultLocale;
  const dict = dictionaries[locale].notFound;

  return (
    <main
      id="main"
      className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-6 py-16 sm:px-16"
    >
      {/* not-found では metadata を書き出せないので、React 19 の <title> で設定する */}
      <title>{`${dict.title} | ${host}`}</title>
      <p className="font-mono text-sm text-sky-700 dark:text-sky-400">404</p>
      <h1 className="text-3xl font-bold tracking-tight">{dict.title}</h1>
      <p className="text-zinc-700 dark:text-zinc-300">{dict.body}</p>
      <a
        href={localePath(locale)}
        className="self-start py-1 font-medium text-sky-700 underline underline-offset-4 hover:text-sky-900 dark:text-sky-400 dark:hover:text-sky-300"
      >
        {dict.backHome} →
      </a>
    </main>
  );
}
