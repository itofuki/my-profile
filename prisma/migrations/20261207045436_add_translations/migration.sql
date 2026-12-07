-- CreateEnum
CREATE TYPE "locale" AS ENUM ('ja', 'en');

-- CreateTable
CREATE TABLE "profile_translation" (
    "profile_id" INTEGER NOT NULL,
    "locale" "locale" NOT NULL,
    "name" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "location" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profile_translation_pkey" PRIMARY KEY ("profile_id","locale")
);

-- CreateTable
CREATE TABLE "highlight_translation" (
    "highlight_id" INTEGER NOT NULL,
    "locale" "locale" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "link_label" TEXT,
    "link_url" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "highlight_translation_pkey" PRIMARY KEY ("highlight_id","locale")
);

-- CreateTable
CREATE TABLE "skill_category_translation" (
    "category_id" INTEGER NOT NULL,
    "locale" "locale" NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "skill_category_translation_pkey" PRIMARY KEY ("category_id","locale")
);

-- CreateTable
CREATE TABLE "project_translation" (
    "project_id" INTEGER NOT NULL,
    "locale" "locale" NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_translation_pkey" PRIMARY KEY ("project_id","locale")
);

-- CreateTable
CREATE TABLE "career_translation" (
    "career_id" INTEGER NOT NULL,
    "locale" "locale" NOT NULL,
    "organization" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "career_translation_pkey" PRIMARY KEY ("career_id","locale")
);

-- CreateIndex
CREATE UNIQUE INDEX "skill_category_translation_locale_name_key" ON "skill_category_translation"("locale", "name");

-- AddForeignKey
ALTER TABLE "profile_translation" ADD CONSTRAINT "profile_translation_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "highlight_translation" ADD CONSTRAINT "highlight_translation_highlight_id_fkey" FOREIGN KEY ("highlight_id") REFERENCES "highlight"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_category_translation" ADD CONSTRAINT "skill_category_translation_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "skill_category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_translation" ADD CONSTRAINT "project_translation_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_translation" ADD CONSTRAINT "career_translation_career_id_fkey" FOREIGN KEY ("career_id") REFERENCES "career"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- =====================================================================
-- 手書き：Prisma のスキーマでは表現できない制約
-- =====================================================================

ALTER TABLE "profile_translation"
  ADD CONSTRAINT "profile_translation_name_not_blank_chk" CHECK (btrim("name") <> ''),
  ADD CONSTRAINT "profile_translation_headline_not_blank_chk" CHECK (btrim("headline") <> '');

ALTER TABLE "highlight_translation"
  ADD CONSTRAINT "highlight_translation_title_not_blank_chk" CHECK (btrim("title") <> ''),
  ADD CONSTRAINT "highlight_translation_body_not_blank_chk" CHECK (btrim("body") <> ''),
  -- リンクは表示名と URL が揃っているときだけ意味がある（元の highlight と同じ制約）
  ADD CONSTRAINT "highlight_translation_link_pair_chk" CHECK (("link_label" IS NULL) = ("link_url" IS NULL)),
  ADD CONSTRAINT "highlight_translation_link_url_scheme_chk" CHECK ("link_url" IS NULL OR "link_url" ~ '^https?://');

ALTER TABLE "skill_category_translation"
  ADD CONSTRAINT "skill_category_translation_name_not_blank_chk" CHECK (btrim("name") <> '');

ALTER TABLE "project_translation"
  ADD CONSTRAINT "project_translation_title_not_blank_chk" CHECK (btrim("title") <> '');

ALTER TABLE "career_translation"
  ADD CONSTRAINT "career_translation_organization_not_blank_chk" CHECK (btrim("organization") <> '');

-- =====================================================================
-- データの移行（expand）：既存の内容を日本語の翻訳としてコピーする
--
-- 古いカラムはまだ削除しない。本番ではマイグレーションの適用後、新しいコードに
-- 切り替わるまでの間も古いコードが動いており、古いカラムを読んでいるため。
-- 削除は新しいコードが本番に出たあとの別のマイグレーション（contract）で行う。
-- =====================================================================

INSERT INTO "profile_translation" ("profile_id", "locale", "name", "headline", "summary", "location")
SELECT "id", 'ja', "name", "headline", "summary", "location" FROM "profile";

INSERT INTO "highlight_translation" ("highlight_id", "locale", "title", "body", "link_label", "link_url")
SELECT "id", 'ja', "title", "body", "link_label", "link_url" FROM "highlight";

INSERT INTO "skill_category_translation" ("category_id", "locale", "name")
SELECT "id", 'ja', "name" FROM "skill_category";

INSERT INTO "project_translation" ("project_id", "locale", "title", "summary", "description")
SELECT "id", 'ja', "title", "summary", "description" FROM "project";

INSERT INTO "career_translation" ("career_id", "locale", "organization", "title", "description")
SELECT "id", 'ja', "organization", "title", "description" FROM "career";
