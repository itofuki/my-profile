import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { isLocale, locales } from "@/lib/i18n/config";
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

// このサイトが DB の制約で整合性を守っていることを、画像でも一目で伝える
// （prisma/migrations/20261205064700_redesign_domain_model の排他制約と同じ内容）
const sql = [
  "ALTER TABLE career ADD CONSTRAINT career_education_no_overlap_excl",
  "  EXCLUDE USING gist (",
  "    kind WITH =, daterange(start_date, end_date, '[)') WITH &&",
  "  ) WHERE (kind = 'EDUCATION');",
];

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

  const [regular, bold, mono] = await Promise.all([
    loadGoogleFont("Noto Sans JP", 400, `${host}${headline}`),
    loadGoogleFont("Noto Sans JP", 700, name),
    loadGoogleFont("Geist Mono", 400, sql.join("")),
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
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          padding: "20px 28px",
          borderRadius: 12,
          background: "#f4f4f5",
          color: "#52525b",
          fontFamily: "Geist Mono",
          fontSize: 21,
          lineHeight: 1.5,
        }}
      >
        {sql.map((line) => (
          <div key={line} style={{ display: "flex", whiteSpace: "pre" }}>
            {line}
          </div>
        ))}
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Noto Sans JP", data: regular, weight: 400, style: "normal" },
        { name: "Noto Sans JP", data: bold, weight: 700, style: "normal" },
        { name: "Geist Mono", data: mono, weight: 400, style: "normal" },
      ],
    },
  );
}
