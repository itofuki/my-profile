import { defaultLocale, isLocale } from "./config";

/**
 * リクエストのパスから、proxy で行う処理を決める。
 *
 * - `/en`、`/en/...`：そのまま（app/[lang] の lang = "en" で表示する）
 * - `/ja`、`/ja/...`：既定の言語なので、言語を付けない URL へ 308 で転送する（URL を 1 つにまとめる）
 * - それ以外：既定の言語のページとして表示するため、内部で `/ja/...` に書き換える（URL は変わらない）
 * - 例外：OGP 画像やアイコンなど、Next.js がメタデータとして自動で作る画像は何もしない。
 *   Next.js は日本語版の OGP 画像を `/ja/opengraph-image` と書くので、転送すると SNS によっては画像を取得できない。
 *   `/apple-icon` は app/ 直下にあり、`/ja/apple-icon` に書き換えると 404 になる。
 */
export type RouteAction =
  | { type: "next" }
  | { type: "redirect"; path: string }
  | { type: "rewrite"; path: string };

/** Next.js がメタデータとして作る画像のファイル名（拡張子なしで配信されるもの） */
const metadataImage = /^(opengraph-image|twitter-image|icon|apple-icon)$/;

export const resolveRoute = (pathname: string): RouteAction => {
  const segments = pathname.split("/");
  if (metadataImage.test(segments.at(-1) ?? "")) return { type: "next" };

  const [, first = ""] = segments;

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
