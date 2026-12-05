/*
  Warnings:

  - You are about to drop the `Post` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `User` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "skill_level" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT');

-- CreateEnum
CREATE TYPE "career_kind" AS ENUM ('EDUCATION', 'WORK', 'INTERNSHIP');

-- DropForeignKey
ALTER TABLE "Post" DROP CONSTRAINT "Post_authorId_fkey";

-- DropTable
DROP TABLE "Post";

-- DropTable
DROP TABLE "User";

-- CreateTable
CREATE TABLE "profile" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "name" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "location" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "social_link" (
    "id" SERIAL NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "social_link_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skill_category" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "skill_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skill" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "level" "skill_level" NOT NULL,
    "category_id" INTEGER NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "skill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "description" TEXT,
    "url" TEXT,
    "repo_url" TEXT,
    "started_on" DATE NOT NULL,
    "ended_on" DATE,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_skill" (
    "project_id" INTEGER NOT NULL,
    "skill_id" INTEGER NOT NULL,

    CONSTRAINT "project_skill_pkey" PRIMARY KEY ("project_id","skill_id")
);

-- CreateTable
CREATE TABLE "career" (
    "id" SERIAL NOT NULL,
    "kind" "career_kind" NOT NULL,
    "organization" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "career_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "social_link_label_key" ON "social_link"("label");

-- CreateIndex
CREATE UNIQUE INDEX "skill_category_name_key" ON "skill_category"("name");

-- CreateIndex
CREATE INDEX "skill_category_id_sort_order_idx" ON "skill"("category_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "project_slug_key" ON "project"("slug");

-- CreateIndex
CREATE INDEX "project_skill_skill_id_idx" ON "project_skill"("skill_id");

-- CreateIndex
CREATE INDEX "career_start_date_idx" ON "career"("start_date" DESC);

-- AddForeignKey
ALTER TABLE "skill" ADD CONSTRAINT "skill_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "skill_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_skill" ADD CONSTRAINT "project_skill_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_skill" ADD CONSTRAINT "project_skill_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- =====================================================================
-- ここから下は手書き：Prisma のスキーマでは表現できない制約
-- （Prisma はこれらを管理しないため、変更するときもマイグレーション SQL で行う）
-- =====================================================================

-- 排他制約で「= 演算子」を GiST インデックスに載せるために必要
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- profile: 1 行だけのテーブルにする
ALTER TABLE "profile"
  ADD CONSTRAINT "profile_singleton_chk" CHECK ("id" = 1),
  ADD CONSTRAINT "profile_name_not_blank_chk" CHECK (btrim("name") <> ''),
  ADD CONSTRAINT "profile_headline_not_blank_chk" CHECK (btrim("headline") <> '');

-- social_link: 空のラベル、想定外のスキーム（javascript: など）を拒否する
ALTER TABLE "social_link"
  ADD CONSTRAINT "social_link_label_not_blank_chk" CHECK (btrim("label") <> ''),
  ADD CONSTRAINT "social_link_url_scheme_chk" CHECK ("url" ~ '^(https?://|mailto:)');

ALTER TABLE "skill_category"
  ADD CONSTRAINT "skill_category_name_not_blank_chk" CHECK (btrim("name") <> '');

-- skill: 大文字・小文字の違いだけの重複を防ぐ（式インデックス）
ALTER TABLE "skill"
  ADD CONSTRAINT "skill_name_not_blank_chk" CHECK (btrim("name") <> '');
CREATE UNIQUE INDEX "skill_name_lower_key" ON "skill" (lower("name"));

-- project: URL に使う slug の形式、期間の前後関係、URL のスキーム
ALTER TABLE "project"
  ADD CONSTRAINT "project_slug_format_chk" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ADD CONSTRAINT "project_title_not_blank_chk" CHECK (btrim("title") <> ''),
  ADD CONSTRAINT "project_period_chk" CHECK ("ended_on" IS NULL OR "ended_on" >= "started_on"),
  ADD CONSTRAINT "project_url_scheme_chk" CHECK ("url" IS NULL OR "url" ~ '^https?://'),
  ADD CONSTRAINT "project_repo_url_scheme_chk" CHECK ("repo_url" IS NULL OR "repo_url" ~ '^https?://');

-- career: 期間の前後関係
ALTER TABLE "career"
  ADD CONSTRAINT "career_organization_not_blank_chk" CHECK (btrim("organization") <> ''),
  ADD CONSTRAINT "career_period_chk" CHECK ("end_date" IS NULL OR "end_date" >= "start_date");

-- career: 学歴同士は在籍期間が重ならない（排他制約）
-- daterange の '[)' は終了日を含まない範囲。end_date が NULL なら「現在まで」（上限なし）として扱う。
-- 職歴・インターンは掛け持ちがありうるので対象外にしている。
ALTER TABLE "career"
  ADD CONSTRAINT "career_education_no_overlap_excl"
  EXCLUDE USING gist (
    "kind" WITH =,
    daterange("start_date", "end_date", '[)') WITH &&
  ) WHERE ("kind" = 'EDUCATION');
