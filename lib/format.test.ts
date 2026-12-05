import { describe, expect, it } from "vitest";
import { formatPeriod, formatYearMonth, isExternalLink } from "./format";

describe("isExternalLink", () => {
  it("http/https の URL は外部リンク", () => {
    expect(isExternalLink("https://example.com")).toBe(true);
    expect(isExternalLink("http://example.com")).toBe(true);
  });

  it("サイト内のパスや mailto は外部リンクではない", () => {
    expect(isExternalLink("/about")).toBe(false);
    expect(isExternalLink("mailto:me@example.com")).toBe(false);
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

  it("終了日が null なら「現在」", () => {
    expect(formatPeriod(new Date("2024-04-01T00:00:00Z"), null)).toBe(
      "2024年4月 〜 現在",
    );
  });
});
