import type { NextConfig } from "next";

/**
 * すべてのレスポンスに付けるセキュリティ関連のヘッダー。
 * HTTPS の強制（Strict-Transport-Security）は Vercel が付けるので、ここでは設定しない。
 */
const securityHeaders = [
  // 宣言した Content-Type 以外として解釈させない（MIME スニッフィングの防止）
  { key: "X-Content-Type-Options", value: "nosniff" },
  // 外部サイトへのリンクでは、遷移元としてドメインだけを渡す
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // 他のサイトの iframe に埋め込ませない（クリックジャッキングの防止）
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // 使わないブラウザの機能を無効にする
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  // フレームワーク名を返さない（X-Powered-By: Next.js）
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
};

export default nextConfig;
