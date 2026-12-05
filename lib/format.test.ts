import { describe, expect, it } from "vitest";
import { isExternalLink, profile } from "./profile";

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

describe("profile", () => {
  it("名前と肩書きが空ではない", () => {
    expect(profile.name).not.toBe("");
    expect(profile.title).not.toBe("");
  });
});
