#!/usr/bin/env bash
# Vercel でのビルド（package.json の vercel-build から呼ばれる）
#
# 本番（VERCEL_ENV=production）のときだけ、ビルドの前にマイグレーションを適用する。
# プレビュー（PR ごとのデプロイ）では適用しない。
#   プレビューも本番と同じ DB を使っている場合、マージ前のマイグレーションが
#   本番 DB に適用されてしまうため。
set -euo pipefail

if [ "${VERCEL_ENV:-}" = "production" ]; then
  echo "▶ 本番 DB にマイグレーションを適用します"
  npx prisma migrate deploy
else
  echo "▶ ${VERCEL_ENV:-local} 環境なのでマイグレーションは適用しません"
fi

npx next build
