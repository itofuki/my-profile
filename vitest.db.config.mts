// DB に接続するテスト（*.db.test.ts）用の設定: npm run test:db
// DATABASE_URL の DB に対して実行する。各テストはロールバックするのでデータは残らない。
import "dotenv/config";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    include: ["**/*.db.test.ts"],
    exclude: ["node_modules", ".next", "app/generated"],
  },
});
