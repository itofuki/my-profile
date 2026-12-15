import { describe, expect, it } from "vitest";
import { keyFacts } from "./key-facts";

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const now = d("2026-12-15");

describe("keyFacts", () => {
  it("在学中の学歴の終了日を、卒業見込みにする", () => {
    const facts = keyFacts(
      {
        careers: [
          { kind: "INTERNSHIP", endDate: d("2027-01-31") },
          { kind: "EDUCATION", endDate: d("2028-03-31") },
        ],
        certifications: [],
        projects: [],
      },
      now,
    );
    expect(facts.graduation).toEqual(d("2028-03-31"));
  });

  it("卒業済みなら卒業見込みは出さない", () => {
    const facts = keyFacts(
      {
        careers: [{ kind: "EDUCATION", endDate: d("2024-03-31") }],
        certifications: [],
        projects: [],
      },
      now,
    );
    expect(facts.graduation).toBeNull();
  });

  it("資格は最も新しいものを出す", () => {
    const facts = keyFacts(
      {
        careers: [],
        certifications: [
          { acquiredOn: d("2025-03-01"), t: { name: "基本情報" } },
          { acquiredOn: d("2025-07-01"), t: { name: "応用情報" } },
        ],
        projects: [],
      },
      now,
    );
    expect(facts.latestCertification).toBe("応用情報");
  });

  it("URL のある制作物だけを数える", () => {
    const facts = keyFacts(
      {
        careers: [],
        certifications: [],
        projects: [{ url: "https://a.example" }, { url: null }],
      },
      now,
    );
    expect(facts.publishedProjects).toBe(1);
    expect(facts.latestCertification).toBeNull();
  });
});
