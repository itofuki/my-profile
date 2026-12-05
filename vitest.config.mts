import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    include: ["**/*.test.ts"],
    // DB に接続するテストは npm run test:db で別に実行する
    exclude: ["node_modules", ".next", "app/generated", "**/*.db.test.ts"],
  },
});
