import { NextResponse, type NextRequest } from "next/server";
import { resolveRoute } from "@/lib/i18n/routing";

/**
 * 言語ごとの URL の振り分け（ルールは lib/i18n/routing.ts）。
 * 日本語は `/`、英語は `/en` で表示する。ページの実体は app/[lang] にある。
 */
export function proxy(request: NextRequest) {
  const action = resolveRoute(request.nextUrl.pathname);
  if (action.type === "next") return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = action.path;
  return action.type === "redirect"
    ? NextResponse.redirect(url, 308)
    : NextResponse.rewrite(url);
}

export const config = {
  // Next.js の内部ファイルと、拡張子の付いた静的ファイル（favicon.ico など）は対象外
  matcher: ["/((?!_next/|.*\\..*).*)"],
};
