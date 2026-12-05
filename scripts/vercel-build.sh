#!/usr/bin/env bash
# Vercel でのビルド（package.json の vercel-build から呼ばれる）
#
# 本番（VERCEL_ENV=production）では「マイグレーション → ビルド → seed」の順に実行する。
#   - マイグレーション：新しいコードが使うテーブルやカラムを先に作る
#   - seed：プロフィールの内容（prisma/seed.ts）を本番 DB に反映する。
#     ビルドの後にするのは、ビルドが失敗したときに内容だけが先に変わらないようにするため。
#     seed は 1 トランザクションで「全削除 → 投入」するので、失敗しても元の内容が残る。
#
# プレビュー（PR ごとのデプロイ）ではどちらも実行しない。
#   プレビューも本番と同じ DB を使っているため、マージ前の変更が本番 DB に入ってしまう。
set -euo pipefail

if [ "${VERCEL_ENV:-}" = "production" ]; then
  echo "▶ 本番 DB にマイグレーションを適用します"
  npx prisma migrate deploy
else
  echo "▶ ${VERCEL_ENV:-local} 環境なのでマイグレーションと seed は実行しません"
fi

npx next build

if [ "${VERCEL_ENV:-}" = "production" ]; then
  echo "▶ 本番 DB に seed（プロフィールの内容）を反映します"
  npx prisma db seed
fi
