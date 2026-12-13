import { describe, expect, it } from "vitest";
import {
  formatPeriod,
  formatYearMonth,
  isChromeWebStore,
  isExternalLink,
  toSitePath,
} from "./format";
import { siteUrl } from "./site";

describe("isExternalLink", () => {
  it("http/https の URL は外部リンク", () => {
    expect(isExternalLink("https://example.com")).toBe(true);
    expect(isExternalLink("http://example.com")).toBe(true);
  });

  it("サイト内のパスや mailto は外部リンクではない", () => {
    expect(isExternalLink("/about")).toBe(false);
    expect(isExternalLink("mailto:me@example.com")).toBe(false);
  });

  it("このサイトの URL は外部リンクではない", () => {
    expect(isExternalLink(`${siteUrl}/db`)).toBe(false);
    expect(isExternalLink(`${siteUrl}.evil.example/db`)).toBe(true);
  });
});

describe("toSitePath", () => {
  it("このサイトの URL をサイト内のパスにする", () => {
    expect(toSitePath(`${siteUrl}/en/db`)).toBe("/en/db");
    expect(toSitePath(siteUrl)).toBe("/");
  });

  it("ほかのサイトの URL はそのまま", () => {
    expect(toSitePath("https://github.com/itofuki")).toBe(
      "https://github.com/itofuki",
    );
    expect(toSitePath(`${siteUrl}.evil.example/db`)).toBe(
      `${siteUrl}.evil.example/db`,
    );
  });
});

describe("formatYearMonth", () => {
  it("UTC の日付として年月を返す（タイムゾーンで月がずれない）", () => {
    expect(formatYearMonth(new Date("2024-04-01T00:00:00Z"))).toBe("2024年4月");
    expect(formatYearMonth(new Date("2024-03-31T00:00:00Z"))).toBe("2024年3月");
  });
});

describe("formatPeriod", () => {
  it("終了日があれば期間を返す", () => {
    expect(
      formatPeriod(
        new Date("2020-04-01T00:00:00Z"),
        new Date("2024-03-31T00:00:00Z"),
      ),
    ).toBe("2020年4月 〜 2024年3月");
  });

  it("終了日が未来なら「（見込み）」を付ける", () => {
    const now = new Date("2026-12-06T00:00:00Z");
    expect(
      formatPeriod(
        new Date("2024-04-01T00:00:00Z"),
        new Date("2028-03-31T00:00:00Z"),
        "ja",
        now,
      ),
    ).toBe("2024年4月 〜 2028年3月（見込み）");
  });

  it("終了日が過去なら「（見込み）」を付けない", () => {
    const now = new Date("2028-04-01T00:00:00Z");
    expect(
      formatPeriod(
        new Date("2024-04-01T00:00:00Z"),
        new Date("2028-03-31T00:00:00Z"),
        "ja",
        now,
      ),
    ).toBe("2024年4月 〜 2028年3月");
  });

  it("終了日が null なら「現在」", () => {
    expect(formatPeriod(new Date("2024-04-01T00:00:00Z"), null)).toBe(
      "2024年4月 〜 現在",
    );
  });
});

describe("英語", () => {
  const now = new Date("2026-12-07T00:00:00Z");

  it("年月を「Apr 2024」の形にする", () => {
    expect(formatYearMonth(new Date("2024-04-01T00:00:00Z"), "en")).toBe(
      "Apr 2024",
    );
  });

  it("期間と「Present」「(expected)」", () => {
    const start = new Date("2024-04-01T00:00:00Z");
    expect(formatPeriod(start, null, "en", now)).toBe("Apr 2024 – Present");
    expect(
      formatPeriod(start, new Date("2028-03-31T00:00:00Z"), "en", now),
    ).toBe("Apr 2024 – Mar 2028 (expected)");
    expect(
      formatPeriod(start, new Date("2025-03-31T00:00:00Z"), "en", now),
    ).toBe("Apr 2024 – Mar 2025");
  });
});

describe("isChromeWebStore", () => {
  it("Chrome ウェブストアのページを見分ける", () => {
    expect(
      isChromeWebStore("https://chromewebstore.google.com/detail/x/abc"),
    ).toBe(true);
    expect(isChromeWebStore("https://fms-iput.app")).toBe(false);
    expect(
      isChromeWebStore("https://chromewebstore.google.com.evil.example/"),
    ).toBe(false);
    expect(isChromeWebStore("/db")).toBe(false);
  });
});
