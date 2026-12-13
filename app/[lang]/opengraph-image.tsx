import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { isLocale, locales } from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { loadGoogleFont } from "@/lib/og/font";
import { getProfilePage } from "@/lib/queries/profile-page";
import { siteUrl } from "@/lib/site";

/**
 * SNS や Slack でリンクを共有したときに表示される画像（OGP 画像）。
 * 言語ごとにビルド時に作る（/opengraph-image と /en/opengraph-image）。
 * 内容はページと同じく DB から取得する。
 */
export const alt = "itofuki.dev";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// ページと同じく、対応している言語の分だけビルド時に作る（表示のたびに DB へ問い合わせない）
export const generateStaticParams = () => locales.map((lang) => ({ lang }));
export const dynamicParams = false;
export const revalidate = 86400;

const host = new URL(siteUrl).host;

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { profile } = await getProfilePage(lang);
  const name = profile?.name ?? host;
  const headline = profile?.headline ?? "";
  // 強みを DB に絞らず、いくつかの面から一目で伝える
  const strengths = dictionaries[lang].meta.ogStrengths;

  const [regular, bold] = await Promise.all([
    loadGoogleFont("Noto Sans JP", 400, `${host}${headline}`),
    loadGoogleFont("Noto Sans JP", 700, `${name}${strengths.join("")}`),
  ]);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: "#ffffff",
        color: "#18181b",
        fontFamily: "Noto Sans JP",
        borderTop: "16px solid #0369a1",
      }}
    >
      <div style={{ display: "flex", fontSize: 28, color: "#0369a1" }}>
        {host}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", fontSize: 84, fontWeight: 700 }}>
          {name}
        </div>
        <div style={{ display: "flex", fontSize: 40, color: "#3f3f46" }}>
          {headline}
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
        {strengths.map((label) => (
          <div
            key={label}
            style={{
              display: "flex",
              padding: "10px 22px",
              borderRadius: 999,
              background: "#e0f2fe",
              color: "#075985",
              fontSize: 26,
              fontWeight: 700,
            }}
          >
            {label}
          </div>
        ))}
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Noto Sans JP", data: regular, weight: 400, style: "normal" },
        { name: "Noto Sans JP", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}
