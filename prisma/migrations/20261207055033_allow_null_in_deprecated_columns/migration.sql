-- #26 contract の 1 段階目：翻訳テーブルへ移行した古いカラムを NULL 許可にする
--
-- 古いカラムを削除する前に、アプリがそれらを読み書きしない状態を本番に出す必要がある。
-- Prisma は取得時にモデルの全カラムを SELECT するため、古いカラムを読むコードが動いている間に
-- カラムを削除すると、新しいコードに切り替わるまでの間ページがエラーになる。
--   1. この変更：NULL を許可して書き込みを不要にし、アプリは omit で読まないようにする
--   2. 次の変更：1 が本番に出たあとでカラムを削除する
-- NOT NULL を外すだけなので、今動いている古いコードにも影響はない。

-- AlterTable
ALTER TABLE "career" ALTER COLUMN "organization" DROP NOT NULL,
ALTER COLUMN "title" DROP NOT NULL;

-- AlterTable
ALTER TABLE "highlight" ALTER COLUMN "title" DROP NOT NULL,
ALTER COLUMN "body" DROP NOT NULL;

-- AlterTable
ALTER TABLE "profile" ALTER COLUMN "name" DROP NOT NULL,
ALTER COLUMN "headline" DROP NOT NULL,
ALTER COLUMN "summary" DROP NOT NULL;

-- AlterTable
ALTER TABLE "project" ALTER COLUMN "title" DROP NOT NULL,
ALTER COLUMN "summary" DROP NOT NULL;

-- AlterTable
ALTER TABLE "skill_category" ALTER COLUMN "name" DROP NOT NULL;
