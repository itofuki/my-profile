import { defaultLocale, isLocale } from "./config";

/**
 * リクエストのパスから、proxy で行う処理を決める。
 *
 * - `/en`、`/en/...`：そのまま（app/[lang] の lang = "en" で表示する）
 * - `/ja`、`/ja/...`：既定の言語なので、言語を付けない URL へ 308 で転送する（URL を 1 つにまとめる）
 * - それ以外：既定の言語のページとして表示するため、内部で `/ja/...` に書き換える（URL は変わらない）
 */
export type RouteAction =
  | { type: "next" }
  | { type: "redirect"; path: string }
  | { type: "rewrite"; path: string };

export const resolveRoute = (pathname: string): RouteAction => {
  const [, first = ""] = pathname.split("/");

  if (first === defaultLocale) {
    const rest = pathname.slice(defaultLocale.length + 1);
    return { type: "redirect", path: rest === "" ? "/" : rest };
  }
  if (isLocale(first)) return { type: "next" };

  return {
    type: "rewrite",
    path:
      pathname === "/" ? `/${defaultLocale}` : `/${defaultLocale}${pathname}`,
  };
};
