-- CreateTable
CREATE TABLE "certification" (
    "id" SERIAL NOT NULL,
    "acquired_on" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "certification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certification_translation" (
    "certification_id" INTEGER NOT NULL,
    "locale" "locale" NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "certification_translation_pkey" PRIMARY KEY ("certification_id","locale")
);

-- CreateIndex
CREATE INDEX "certification_acquired_on_idx" ON "certification"("acquired_on" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "certification_translation_locale_name_key" ON "certification_translation"("locale", "name");

-- AddForeignKey
ALTER TABLE "certification_translation" ADD CONSTRAINT "certification_translation_certification_id_fkey" FOREIGN KEY ("certification_id") REFERENCES "certification"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- =====================================================================
-- 手書き：Prisma のスキーマでは表現できない制約
-- =====================================================================

ALTER TABLE "certification_translation"
  ADD CONSTRAINT "certification_translation_name_not_blank_chk" CHECK (btrim("name") <> '');
