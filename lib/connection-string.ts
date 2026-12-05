/**
 * 接続文字列の sslmode を、今の pg の実際の動きに合わせて verify-full に揃える。
 *
 * 今の pg は sslmode=prefer / require / verify-ca を verify-full
 * （サーバー証明書とホスト名を検証する）として扱っているが、次のメジャーバージョンでは
 * libpq と同じ、より弱い意味に変わる予定で、そのことを警告として出力する。
 * 安全側の今の動きを明示して、意図せず検証が弱まらないようにする。
 *
 * sslmode がない接続文字列（ローカルの DB など）は変更しない。
 */
const aliasesOfVerifyFull = new Set(["prefer", "require", "verify-ca"]);

export const withVerifyFullSsl = (connectionString: string): string => {
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    // URL として解釈できない形式（キーワード形式など）はそのまま渡す
    return connectionString;
  }
  const mode = url.searchParams.get("sslmode");
  if (mode === null || !aliasesOfVerifyFull.has(mode)) return connectionString;
  url.searchParams.set("sslmode", "verify-full");
  return url.toString();
};
