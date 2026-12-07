#!/usr/bin/env bash
# Vercel でのビルド（package.json の vercel-build から呼ばれる）
#
# ページはビルド時に DB から内容を取得して HTML を作る（静的生成、#28）。
# そのため本番（VERCEL_ENV=production）では「マイグレーション → seed → ビルド」の順に実行する。
#   - マイグレーション：新しいコードが使うテーブルやカラムを先に作る
#   - seed：プロフィールの内容（prisma/seed.ts）を本番 DB に反映する。
#     ビルドがこの内容から HTML を作るので、ビルドより前に実行する。
#     seed は 1 トランザクションで「全削除 → 投入」するので、失敗しても元の内容が残る。
#     ビルドが失敗して内容だけが先に変わっても、公開中のページはビルド済みの HTML なので影響しない。
#
# プレビュー（PR ごとのデプロイ）ではどちらも実行せず、本番 DB の今の内容を読んでビルドする。
#   プレビューも本番と同じ DB を使っているため、マージ前の変更が本番 DB に入ってしまう（分離は #19）。
set -euo pipefail

if [ "${VERCEL_ENV:-}" = "production" ]; then
  echo "▶ 本番 DB にマイグレーションを適用します"
  npx prisma migrate deploy
  echo "▶ 本番 DB に seed（プロフィールの内容）を反映します"
  npx prisma db seed
else
  echo "▶ ${VERCEL_ENV:-local} 環境なのでマイグレーションと seed は実行しません"
fi

npx next build
