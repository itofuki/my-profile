/**
 * DB の制約が不正なデータを拒否することを確かめるテスト。
 * アプリのバリデーションを通らない経路（SQL の直接実行など）でも
 * 整合性が守られることを保証するため、ORM を使わず SQL で検証する。
 */
import type { Client } from "pg";
import { describe, expect, it } from "vitest";
import { expectViolation, SqlState, withRollback } from "./helpers";

// カテゴリ名は翻訳テーブル（skill_category_translation）にあるので、元の行は名前を持たない
const insertCategory = async (c: Client) =>
  (
    await c.query<{ id: number }>(
      `INSERT INTO skill_category DEFAULT VALUES RETURNING id`,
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
      `INSERT INTO project (slug, started_on) VALUES ($1, '2024-01-01') RETURNING id`,
      [slug],
    )
  ).rows[0].id;

// seed 済みのデータと衝突しない値を使う
const unique = () => `t${Date.now()}${Math.floor(Math.random() * 1e6)}`;

describe("profile", () => {
  it("2 行目は作れない（id = 1 の 1 行だけ）", () =>
    withRollback(async (c) => {
      await expectViolation(c, `INSERT INTO profile (id) VALUES (2)`, [], {
        code: SqlState.checkViolation,
        constraint: "profile_singleton_chk",
      });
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
      const categoryId = await insertCategory(c);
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
      const categoryId = await insertCategory(c);
      await expectViolation(
        c,
        `INSERT INTO skill (name, level, category_id) VALUES ($1, 'GOD', $2)`,
        [unique(), categoryId],
        { code: SqlState.invalidTextRepresentation },
      );
    }));

  it("スキルが残っているカテゴリは削除できない", () =>
    withRollback(async (c) => {
      const categoryId = await insertCategory(c);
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
        `INSERT INTO project (slug, started_on, ended_on)
         VALUES ($1, '2024-04-01', '2024-03-31')`,
        [unique()],
        { code: SqlState.checkViolation, constraint: "project_period_chk" },
      );
    }));

  it("URL に使えない slug は拒否する", () =>
    withRollback(async (c) => {
      for (const slug of ["Has Space", "UPPER", "-leading", "trailing-"]) {
        await expectViolation(
          c,
          `INSERT INTO project (slug, started_on) VALUES ($1, '2024-01-01')`,
          [slug],
          {
            code: SqlState.checkViolation,
            constraint: "project_slug_format_chk",
          },
        );
      }
    }));

  it("アイコンは /projects/ の下の画像だけ（外部の URL や ../ は拒否する）", () =>
    withRollback(async (c) => {
      const id = await insertProject(c, unique());
      const update = `UPDATE project SET icon_path = $1 WHERE id = $2`;
      for (const bad of [
        "https://example.com/a.png",
        "/projects/../secret.png",
        "/projects/a.exe",
      ]) {
        await expectViolation(c, update, [bad, id], {
          code: SqlState.checkViolation,
          constraint: "project_icon_path_chk",
        });
      }
      await c.query(update, ["/projects/my-app.svg", id]);
    }));

  it("制作物で使われているスキルは削除できない", () =>
    withRollback(async (c) => {
      const skillId = await insertSkill(c, await insertCategory(c), unique());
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
      const skillId = await insertSkill(c, await insertCategory(c), unique());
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
  const insertCareer = `INSERT INTO career (kind, start_date, end_date) VALUES ($1, $2, $3)`;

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

describe("highlight_translation のリンク", () => {
  const insertLink = async (
    c: Client,
    linkLabel: string | null,
    linkUrl: string | null,
  ) => {
    const { rows } = await c.query<{ id: number }>(
      `INSERT INTO highlight DEFAULT VALUES RETURNING id`,
    );
    await c.query(
      `INSERT INTO highlight_translation (highlight_id, locale, title, body, link_label, link_url)
       VALUES ($1, 'ja', 'T', 'B', $2, $3)`,
      [rows[0].id, linkLabel, linkUrl],
    );
  };

  it("リンクの表示名だけ、URL だけの行は拒否する", () =>
    withRollback(async (c) => {
      for (const [label, url] of [
        ["見る", null],
        [null, "https://example.com"],
      ]) {
        await c.query("SAVEPOINT pair");
        await expect(insertLink(c, label, url)).rejects.toMatchObject({
          code: SqlState.checkViolation,
          constraint: "highlight_translation_link_pair_chk",
        });
        await c.query("ROLLBACK TO SAVEPOINT pair");
      }
    }));

  it("リンクは両方あるか両方ないなら登録できる", () =>
    withRollback(async (c) => {
      await insertLink(c, "見る", "https://example.com");
      await insertLink(c, null, null);
    }));

  it("http(s) 以外の URL は拒否する", () =>
    withRollback(async (c) => {
      await expect(
        insertLink(c, "見る", "javascript:alert(1)"),
      ).rejects.toMatchObject({
        code: SqlState.checkViolation,
        constraint: "highlight_translation_link_url_scheme_chk",
      });
    }));
});

describe("翻訳テーブル（*_translation）", () => {
  const insertProfileTranslation = `INSERT INTO profile_translation (profile_id, locale, name, headline, summary)
                                    VALUES (1, $1, $2, 'H', 'S')`;

  // profile は 1 行だけのテーブルなので、テスト用に作り直す（ロールバックで元に戻る）
  const resetProfile = async (c: Client) => {
    await c.query(`DELETE FROM profile`);
    await c.query(`INSERT INTO profile (id) VALUES (1)`);
  };

  it("同じ行・同じ言語の翻訳は 2 つ作れない（主キー）", () =>
    withRollback(async (c) => {
      await resetProfile(c);
      await c.query(insertProfileTranslation, ["ja", "伊東"]);
      await expectViolation(c, insertProfileTranslation, ["ja", "別の名前"], {
        code: SqlState.uniqueViolation,
        constraint: "profile_translation_pkey",
      });
      // 別の言語なら作れる
      await c.query(insertProfileTranslation, ["en", "Ito"]);
    }));

  it("対応していない言語は拒否する（enum）", () =>
    withRollback(async (c) => {
      await resetProfile(c);
      await expectViolation(c, insertProfileTranslation, ["fr", "Ito"], {
        code: SqlState.invalidTextRepresentation,
      });
    }));

  it("存在しない行の翻訳は作れない（外部キー）", () =>
    withRollback(async (c) => {
      await c.query(`DELETE FROM profile`);
      await expectViolation(c, insertProfileTranslation, ["ja", "伊東"], {
        code: SqlState.foreignKeyViolation,
        constraint: "profile_translation_profile_id_fkey",
      });
    }));

  it("空白だけの名前は拒否する", () =>
    withRollback(async (c) => {
      await resetProfile(c);
      await expectViolation(c, insertProfileTranslation, ["ja", "  "], {
        code: SqlState.checkViolation,
        constraint: "profile_translation_name_not_blank_chk",
      });
    }));

  it("元の行を削除すると翻訳も消える（CASCADE）", () =>
    withRollback(async (c) => {
      const projectId = await insertProject(c, unique());
      await c.query(
        `INSERT INTO project_translation (project_id, locale, title, summary)
         VALUES ($1, 'ja', 'T', 'S'), ($1, 'en', 'T', 'S')`,
        [projectId],
      );
      await c.query(`DELETE FROM project WHERE id = $1`, [projectId]);
      const { rowCount } = await c.query(
        `SELECT 1 FROM project_translation WHERE project_id = $1`,
        [projectId],
      );
      expect(rowCount).toBe(0);
    }));

  it("強みのリンクは、翻訳ごとに表示名と URL の両方があるか両方ないか", () =>
    withRollback(async (c) => {
      const { rows } = await c.query<{ id: number }>(
        `INSERT INTO highlight DEFAULT VALUES RETURNING id`,
      );
      const insert = `INSERT INTO highlight_translation (highlight_id, locale, title, body, link_label, link_url)
                      VALUES ($1, $2, 'T', 'B', $3, $4)`;
      await expectViolation(c, insert, [rows[0].id, "ja", "見る", null], {
        code: SqlState.checkViolation,
        constraint: "highlight_translation_link_pair_chk",
      });
      // 日本語はリンクあり、英語はリンクなし、のように言語ごとに違ってよい
      await c.query(insert, [rows[0].id, "ja", "見る", "https://example.com"]);
      await c.query(insert, [rows[0].id, "en", null, null]);
    }));

  it("カテゴリ名は同じ言語の中で重複できないが、言語が違えば同じ名前でよい", () =>
    withRollback(async (c) => {
      const a = await insertCategory(c);
      const b = await insertCategory(c);
      const name = unique();
      const insert = `INSERT INTO skill_category_translation (category_id, locale, name) VALUES ($1, $2, $3)`;
      await c.query(insert, [a, "ja", name]);
      await expectViolation(c, insert, [b, "ja", name], {
        code: SqlState.uniqueViolation,
        constraint: "skill_category_translation_locale_name_key",
      });
      await c.query(insert, [b, "en", name]);
    }));
});

describe("certification", () => {
  const insertCertification = async (c: Client) =>
    (
      await c.query<{ id: number }>(
        `INSERT INTO certification (acquired_on) VALUES ('2025-07-01') RETURNING id`,
      )
    ).rows[0].id;
  const insertName = `INSERT INTO certification_translation (certification_id, locale, name) VALUES ($1, $2, $3)`;

  it("取得日のない資格は拒否する（NOT NULL）", () =>
    withRollback(async (c) => {
      await expectViolation(
        c,
        `INSERT INTO certification (acquired_on) VALUES (NULL)`,
        [],
        { code: SqlState.notNullViolation },
      );
    }));

  it("空白だけの名前は拒否する", () =>
    withRollback(async (c) => {
      const id = await insertCertification(c);
      await expectViolation(c, insertName, [id, "ja", " "], {
        code: SqlState.checkViolation,
        constraint: "certification_translation_name_not_blank_chk",
      });
    }));

  it("同じ言語の中で名前は重複できない", () =>
    withRollback(async (c) => {
      const a = await insertCertification(c);
      const b = await insertCertification(c);
      const name = unique();
      await c.query(insertName, [a, "ja", name]);
      await expectViolation(c, insertName, [b, "ja", name], {
        code: SqlState.uniqueViolation,
        constraint: "certification_translation_locale_name_key",
      });
    }));
});
