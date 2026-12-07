import "server-only";

/**
 * OGP 画像用に、Google Fonts からフォントを「使う文字だけ」取得する。
 * OGP 画像の描画（next/og）は日本語のフォントを持っていないため、自分で渡す必要がある。
 * text パラメータで文字を絞ると、数 KB の TrueType フォントが返る。
 * ビルド時に 1 回だけ実行される（ページと同じく静的生成）。
 */
export const loadGoogleFont = async (
  family: "Noto Sans JP" | "Geist Mono",
  weight: 400 | 700,
  text: string,
) => {
  const params = new URLSearchParams({
    family: `${family}:wght@${weight}`,
    text,
  });
  // User-Agent を付けないと、next/og が読める TrueType 形式で返ってくる
  const css = await fetchText(`https://fonts.googleapis.com/css2?${params}`);
  const url = css.match(
    /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/,
  )?.[1];
  if (!url) {
    throw new Error("Google Fonts の CSS にフォントの URL がありません");
  }
  const res = await fetchWithRetry(url);
  return res.arrayBuffer();
};

const fetchText = async (url: string) => (await fetchWithRetry(url)).text();

/** ビルド中の一時的なネットワークエラーで失敗しないよう、数回まで再試行する（#22） */
const fetchWithRetry = async (url: string, attempts = 3): Promise<Response> => {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${url}`);
      return res;
    } catch (e) {
      if (i >= attempts) throw e;
      await new Promise((r) => setTimeout(r, 1000 * i));
    }
  }
};
