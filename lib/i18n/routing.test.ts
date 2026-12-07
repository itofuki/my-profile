import { describe, expect, it } from "vitest";
import { resolveRoute } from "./routing";

describe("resolveRoute", () => {
  it("言語の付かない URL は日本語のページへ内部で書き換える", () => {
    expect(resolveRoute("/")).toEqual({ type: "rewrite", path: "/ja" });
    expect(resolveRoute("/db")).toEqual({ type: "rewrite", path: "/ja/db" });
  });

  it("/en はそのまま表示する", () => {
    expect(resolveRoute("/en")).toEqual({ type: "next" });
    expect(resolveRoute("/en/db")).toEqual({ type: "next" });
  });

  it("/ja は言語の付かない URL へ転送する（URL を 1 つにまとめる）", () => {
    expect(resolveRoute("/ja")).toEqual({ type: "redirect", path: "/" });
    expect(resolveRoute("/ja/db")).toEqual({ type: "redirect", path: "/db" });
  });

  it("言語に似ているが違うパスは日本語のページとして扱う", () => {
    expect(resolveRoute("/english")).toEqual({
      type: "rewrite",
      path: "/ja/english",
    });
    expect(resolveRoute("/jam")).toEqual({ type: "rewrite", path: "/ja/jam" });
  });

  it("OGP 画像やアイコンは転送も書き換えもしない", () => {
    expect(resolveRoute("/ja/opengraph-image")).toEqual({ type: "next" });
    expect(resolveRoute("/en/opengraph-image")).toEqual({ type: "next" });
    expect(resolveRoute("/apple-icon")).toEqual({ type: "next" });
    // 名前が似ているだけのページは対象外
    expect(resolveRoute("/ja/opengraph")).toEqual({
      type: "redirect",
      path: "/opengraph",
    });
  });
});
