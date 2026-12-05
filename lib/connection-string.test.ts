import { describe, expect, it } from "vitest";
import { withVerifyFullSsl } from "./connection-string";

describe("withVerifyFullSsl", () => {
  it.each(["prefer", "require", "verify-ca"])(
    "sslmode=%s は verify-full にする",
    (mode) => {
      const result = new URL(
        withVerifyFullSsl(
          `postgresql://u:p@db.example.com/app?sslmode=${mode}&channel_binding=require`,
        ),
      );
      expect(result.searchParams.get("sslmode")).toBe("verify-full");
      // ほかのパラメータは残す
      expect(result.searchParams.get("channel_binding")).toBe("require");
    },
  );

  it("sslmode がなければ変更しない（ローカルの DB）", () => {
    const local = "postgresql://u:p@localhost:5432/app?schema=public";
    expect(withVerifyFullSsl(local)).toBe(local);
  });

  it("verify-full と disable は変更しない", () => {
    for (const mode of ["verify-full", "disable"]) {
      const s = `postgresql://u:p@db.example.com/app?sslmode=${mode}`;
      expect(withVerifyFullSsl(s)).toBe(s);
    }
  });

  it("パスワードに記号が含まれていても壊さない", () => {
    const result = new URL(
      withVerifyFullSsl(
        "postgresql://u:p%40ss%2Fw0rd@db.example.com/app?sslmode=require",
      ),
    );
    expect(result.password).toBe("p%40ss%2Fw0rd");
    expect(result.searchParams.get("sslmode")).toBe("verify-full");
  });

  it("URL として解釈できない形式はそのまま返す", () => {
    const keyword = "host=localhost dbname=app sslmode=require";
    expect(withVerifyFullSsl(keyword)).toBe(keyword);
  });
});
