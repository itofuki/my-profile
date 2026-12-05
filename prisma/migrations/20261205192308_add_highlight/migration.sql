-- CreateTable
CREATE TABLE "highlight" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "link_label" TEXT,
    "link_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "highlight_pkey" PRIMARY KEY ("id")
);

-- =====================================================================
-- 手書き：Prisma のスキーマでは表現できない制約
-- =====================================================================

ALTER TABLE "highlight"
  ADD CONSTRAINT "highlight_title_not_blank_chk" CHECK (btrim("title") <> ''),
  ADD CONSTRAINT "highlight_body_not_blank_chk" CHECK (btrim("body") <> ''),
  -- リンクは表示名と URL が揃っているときだけ意味がある。片方だけの行を作らせない。
  -- (a IS NULL) = (b IS NULL) は「両方 NULL」または「両方 NOT NULL」のときだけ真になる。
  ADD CONSTRAINT "highlight_link_pair_chk" CHECK (("link_label" IS NULL) = ("link_url" IS NULL)),
  ADD CONSTRAINT "highlight_link_url_scheme_chk" CHECK ("link_url" IS NULL OR "link_url" ~ '^https?://');
