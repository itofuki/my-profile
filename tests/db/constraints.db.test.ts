/**
 * DB の制約が不正なデータを拒否することを確かめるテスト。
 * アプリのバリデーションを通らない経路（SQL の直接実行など）でも
 * 整合性が守られることを保証するため、ORM を使わず SQL で検証する。
 */
import type { Client } from "pg";
import { describe, expect, it } from "vitest";
import { expectViolation, SqlState, withRollback } from "./helpers";

const insertCategory = async (c: Client, name = "テスト") =>
  (
    await c.query<{ id: number }>(
      `INSERT INTO skill_category (name) VALUES ($1) RETURNING id`,
      [name],
    )
  ).rows[0].id;

const insertSkill = async (c: Client, categoryId: number, name: string) =>
  (
    await c.query<{ id: number }>(
      `INSERT INTO skill (name, level, category_id) VALUES ($1, 'BEGINNER', $2) RETURNING id`,
      [name, categoryId],
    )
  ).rows[0].id;

const insertProject = async (c: Client, slug: string) =>
  (
    await c.query<{ id: number }>(
      `INSERT INTO project (slug, title, summary, started_on) VALUES ($1, 'T', 'S', '2024-01-01') RETURNING id`,
      [slug],
    )
  ).rows[0].id;

// seed 済みのデータと衝突しない値を使う
const unique = () => `t${Date.now()}${Math.floor(Math.random() * 1e6)}`;

describe("profile", () => {
  it("2 行目は作れない（id = 1 の 1 行だけ）", () =>
    withRollback(async (c) => {
      await expectViolation(
        c,
        `INSERT INTO profile (id, name, headline, summary) VALUES (2, 'A', 'B', 'C')`,
        [],
        { code: SqlState.checkViolation, constraint: "profile_singleton_chk" },
      );
    }));

  it("空白だけの名前は拒否する", () =>
    withRollback(async (c) => {
      await c.query(`DELETE FROM profile`);
      await expectViolation(
        c,
        `INSERT INTO profile (name, headline, summary) VALUES ('   ', 'B', 'C')`,
        [],
        {
          code: SqlState.checkViolation,
          constraint: "profile_name_not_blank_chk",
        },
      );
    }));
});

describe("social_link", () => {
  it("http(s) と mailto 以外のスキームは拒否する", () =>
    withRollback(async (c) => {
      await expectViolation(
        c,
        `INSERT INTO social_link (label, url) VALUES ($1, 'javascript:alert(1)')`,
        [unique()],
        {
          code: SqlState.checkViolation,
          constraint: "social_link_url_scheme_chk",
        },
      );
      await c.query(
        `INSERT INTO social_link (label, url) VALUES ($1, 'mailto:me@example.com')`,
        [unique()],
      );
    }));
});

describe("skill", () => {
  it("大文字・小文字だけが違う名前は重複として拒否する", () =>
    withRollback(async (c) => {
      const categoryId = await insertCategory(c, unique());
      const name = unique();
      await insertSkill(c, categoryId, name.toUpperCase());
      await expectViolation(
        c,
        `INSERT INTO skill (name, level, category_id) VALUES ($1, 'BEGINNER', $2)`,
        [name.toLowerCase(), categoryId],
        { code: SqlState.uniqueViolation, constraint: "skill_name_lower_key" },
      );
    }));

  it("定義されていないレベルは拒否する（enum）", () =>
    withRollback(async (c) => {
      const categoryId = await insertCategory(c, unique());
      await expectViolation(
        c,
        `INSERT INTO skill (name, level, category_id) VALUES ($1, 'GOD', $2)`,
        [unique(), categoryId],
        { code: SqlState.invalidTextRepresentation },
      );
    }));

  it("スキルが残っているカテゴリは削除できない", () =>
    withRollback(async (c) => {
      const categoryId = await insertCategory(c, unique());
      await insertSkill(c, categoryId, unique());
      await expectViolation(
        c,
        `DELETE FROM skill_category WHERE id = $1`,
        [categoryId],
        {
          code: SqlState.foreignKeyViolation,
          constraint: "skill_category_id_fkey",
        },
      );
    }));
});

describe("project と project_skill", () => {
  it("終了日が開始日より前の期間は拒否する", () =>
    withRollback(async (c) => {
      await expectViolation(
        c,
        `INSERT INTO project (slug, title, summary, started_on, ended_on)
         VALUES ($1, 'T', 'S', '2024-04-01', '2024-03-31')`,
        [unique()],
        { code: SqlState.checkViolation, constraint: "project_period_chk" },
      );
    }));

  it("URL に使えない slug は拒否する", () =>
    withRollback(async (c) => {
      for (const slug of ["Has Space", "UPPER", "-leading", "trailing-"]) {
        await expectViolation(
          c,
          `INSERT INTO project (slug, title, summary, started_on) VALUES ($1, 'T', 'S', '2024-01-01')`,
          [slug],
          {
            code: SqlState.checkViolation,
            constraint: "project_slug_format_chk",
          },
        );
      }
    }));

  it("制作物で使われているスキルは削除できない", () =>
    withRollback(async (c) => {
      const skillId = await insertSkill(
        c,
        await insertCategory(c, unique()),
        unique(),
      );
      const projectId = await insertProject(c, unique());
      await c.query(
        `INSERT INTO project_skill (project_id, skill_id) VALUES ($1, $2)`,
        [projectId, skillId],
      );
      await expectViolation(c, `DELETE FROM skill WHERE id = $1`, [skillId], {
        code: SqlState.foreignKeyViolation,
        constraint: "project_skill_skill_id_fkey",
      });
    }));

  it("制作物を削除すると紐付けも消える（CASCADE）", () =>
    withRollback(async (c) => {
      const skillId = await insertSkill(
        c,
        await insertCategory(c, unique()),
        unique(),
      );
      const projectId = await insertProject(c, unique());
      await c.query(
        `INSERT INTO project_skill (project_id, skill_id) VALUES ($1, $2)`,
        [projectId, skillId],
      );
      await c.query(`DELETE FROM project WHERE id = $1`, [projectId]);
      const { rowCount } = await c.query(
        `SELECT 1 FROM project_skill WHERE project_id = $1`,
        [projectId],
      );
      expect(rowCount).toBe(0);
    }));
});

describe("career", () => {
  const insertCareer = `INSERT INTO career (kind, organization, title, start_date, end_date)
                        VALUES ($1, 'Org', 'Title', $2, $3)`;

  it("終了日が開始日より前の期間は拒否する", () =>
    withRollback(async (c) => {
      await expectViolation(
        c,
        insertCareer,
        ["WORK", "2024-04-01", "2024-03-31"],
        { code: SqlState.checkViolation, constraint: "career_period_chk" },
      );
    }));

  it("学歴同士は期間が重なると拒否する（排他制約）", () =>
    withRollback(async (c) => {
      await c.query(`DELETE FROM career WHERE kind = 'EDUCATION'`);
      await c.query(insertCareer, ["EDUCATION", "2020-04-01", "2023-03-31"]);
      await expectViolation(
        c,
        insertCareer,
        ["EDUCATION", "2023-03-01", "2027-03-31"],
        {
          code: SqlState.exclusionViolation,
          constraint: "career_education_no_overlap_excl",
        },
      );
    }));

  it("学歴の終了日が NULL（在学中）なら、それ以降に始まる学歴は重なりとして拒否する", () =>
    withRollback(async (c) => {
      await c.query(`DELETE FROM career WHERE kind = 'EDUCATION'`);
      await c.query(insertCareer, ["EDUCATION", "2023-04-01", null]);
      await expectViolation(
        c,
        insertCareer,
        ["EDUCATION", "2030-04-01", null],
        { code: SqlState.exclusionViolation },
      );
    }));

  it("卒業日の翌日からの入学は重ならない", () =>
    withRollback(async (c) => {
      await c.query(`DELETE FROM career WHERE kind = 'EDUCATION'`);
      await c.query(insertCareer, ["EDUCATION", "2020-04-01", "2023-03-31"]);
      await c.query(insertCareer, ["EDUCATION", "2023-04-01", null]);
    }));

  it("職歴・インターンは掛け持ちできる（排他制約の対象外）", () =>
    withRollback(async (c) => {
      await c.query(insertCareer, ["INTERNSHIP", "2024-04-01", "2024-09-30"]);
      await c.query(insertCareer, ["INTERNSHIP", "2024-06-01", "2024-08-31"]);
      await c.query(insertCareer, ["WORK", "2024-05-01", null]);
    }));
});

describe("highlight", () => {
  const insertHighlight = `INSERT INTO highlight (title, body, link_label, link_url) VALUES ('T', 'B', $1, $2)`;

  it("リンクの表示名だけ、URL だけの行は拒否する", () =>
    withRollback(async (c) => {
      await expectViolation(c, insertHighlight, ["見る", null], {
        code: SqlState.checkViolation,
        constraint: "highlight_link_pair_chk",
      });
      await expectViolation(c, insertHighlight, [null, "https://example.com"], {
        code: SqlState.checkViolation,
        constraint: "highlight_link_pair_chk",
      });
    }));

  it("リンクは両方あるか両方ないなら登録できる", () =>
    withRollback(async (c) => {
      await c.query(insertHighlight, ["見る", "https://example.com"]);
      await c.query(insertHighlight, [null, null]);
    }));

  it("http(s) 以外の URL は拒否する", () =>
    withRollback(async (c) => {
      await expectViolation(
        c,
        insertHighlight,
        ["見る", "javascript:alert(1)"],
        {
          code: SqlState.checkViolation,
          constraint: "highlight_link_url_scheme_chk",
        },
      );
    }));
});
