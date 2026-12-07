import { notFound } from "next/navigation";

/**
 * /en/xyz や /xyz（内部では /ja/xyz）のような、存在しないパスをすべて受け止めて 404 にする。
 * これがないと、言語のレイアウトの外にある Next.js の初期の 404 ページが表示される。
 * ここで notFound() を呼ぶと、同じ言語のレイアウトの中で app/[lang]/not-found.tsx が表示される。
 */
export default function CatchAll() {
  notFound();
}
