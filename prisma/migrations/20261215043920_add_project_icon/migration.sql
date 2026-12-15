-- AlterTable
ALTER TABLE "project" ADD COLUMN     "icon_path" TEXT;

-- =====================================================================
-- 手書き：Prisma のスキーマでは表現できない制約
-- =====================================================================

-- 画像はこのサイトの public/projects/ に置いたものだけを使う。
-- 外部の URL や、../ を含むパスを入れられないようにする。
ALTER TABLE "project"
  ADD CONSTRAINT "project_icon_path_chk" CHECK ("icon_path" IS NULL OR "icon_path" ~ '^/projects/[a-z0-9-]+\.(png|svg|webp)$');
