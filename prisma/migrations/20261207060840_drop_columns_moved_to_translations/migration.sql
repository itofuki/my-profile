-- #26 contract の 2 段階目：翻訳テーブルへ移行した古いカラムを削除する
--
-- 前の段階（20261207055033_allow_null_in_deprecated_columns）で、アプリと seed は
-- 古いカラムを読み書きしなくなり、その状態が本番に出ている。そのため、このマイグレーションの
-- 適用中に動いているコードも、適用後のコードも、削除するカラムを参照しない。
-- 削除するカラムはすべて空（NULL）で、内容は *_translation テーブルにある。
--
-- これらのカラムに付いていた CHECK 制約（profile_name_not_blank_chk など）は、
-- カラムの削除に合わせて PostgreSQL が自動で削除する。同じ制約は翻訳テーブル側にある。

-- DropIndex
DROP INDEX "skill_category_name_key";

-- AlterTable
ALTER TABLE "career" DROP COLUMN "description",
DROP COLUMN "organization",
DROP COLUMN "title";

-- AlterTable
ALTER TABLE "highlight" DROP COLUMN "body",
DROP COLUMN "link_label",
DROP COLUMN "link_url",
DROP COLUMN "title";

-- AlterTable
ALTER TABLE "profile" DROP COLUMN "headline",
DROP COLUMN "location",
DROP COLUMN "name",
DROP COLUMN "summary";

-- AlterTable
ALTER TABLE "project" DROP COLUMN "description",
DROP COLUMN "summary",
DROP COLUMN "title";

-- AlterTable
ALTER TABLE "skill_category" DROP COLUMN "name";
