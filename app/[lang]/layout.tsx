import type { Metadata } from "next";
import { Geist_Mono, Noto_Sans_JP } from "next/font/google";
import { notFound } from "next/navigation";
import { htmlLang, isLocale, locales } from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { siteUrl } from "@/lib/site";
import "../globals.css";

const notoSansJp = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // 相対 URL（alternates など）をこのドメインの絶対 URL にする
  metadataBase: new URL(siteUrl),
  // 各ページの generateMetadata で上書きされなかったときの既定値
  title: "Profile",
};

// 対応している言語だけページを作り、それ以外（/fr など）は 404 にする
export const generateStaticParams = () => locales.map((lang) => ({ lang }));
export const dynamicParams = false;

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <html lang={htmlLang[lang]}>
      <body
        className={`${notoSansJp.variable} ${geistMono.variable} antialiased`}
      >
        {/* キーボードで操作する人が、ナビを飛ばして本文へ移れるようにする。フォーカスしたときだけ見える */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-sky-700 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          {dictionaries[lang].nav.skipToContent}
        </a>
        {children}
      </body>
    </html>
  );
}
