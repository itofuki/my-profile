import { ImageResponse } from "next/og";

/**
 * iPhone などでホーム画面に追加したときのアイコン（180×180 の PNG）。
 * app/icon.svg と同じデザインを、PNG が必要な環境向けにビルド時に作る。
 */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0369a1",
      }}
    >
      <svg width="120" height="120" viewBox="0 0 32 32">
        <g fill="none" stroke="#ffffff" strokeWidth="2.2">
          <ellipse cx="16" cy="9.5" rx="8" ry="3" />
          <path d="M8 9.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13" />
          <path d="M8 16c0 1.7 3.6 3 8 3s8-1.3 8-3" />
        </g>
      </svg>
    </div>,
    size,
  );
}
