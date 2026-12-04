-- ============================================================
-- E-FIBER — Ruleta de premios (diciembre 2026)
-- Crea las tablas WheelCampaign, WheelPrize y WheelSpin.
-- Solo agrega tablas nuevas: no modifica ni borra datos existentes.
-- Generado con: prisma migrate diff (esquema anterior → prisma/schema.prisma)
-- ============================================================

-- CreateTable
CREATE TABLE "WheelCampaign" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(60) NOT NULL,
    "description" TEXT,
    "terms" TEXT,
    "status" VARCHAR(20) NOT NULL DEFAULT 'Activa',
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WheelCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WheelPrize" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "label" VARCHAR(60) NOT NULL,
    "color" VARCHAR(9) NOT NULL DEFAULT '#F26A1B',
    "weight" INTEGER NOT NULL DEFAULT 1,
    "stock" INTEGER,
    "awarded" INTEGER NOT NULL DEFAULT 0,
    "isWinning" BOOLEAN NOT NULL DEFAULT true,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WheelPrize_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WheelSpin" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "prizeId" TEXT NOT NULL,
    "clientId" TEXT,
    "fullName" VARCHAR(120) NOT NULL,
    "docNumber" VARCHAR(15) NOT NULL,
    "phone" VARCHAR(15) NOT NULL,
    "code" VARCHAR(12) NOT NULL,
    "claimed" BOOLEAN NOT NULL DEFAULT false,
    "claimedAt" TIMESTAMP(3),
    "userAgent" VARCHAR(255),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WheelSpin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WheelCampaign_slug_key" ON "WheelCampaign"("slug");

-- CreateIndex
CREATE INDEX "WheelPrize_campaignId_idx" ON "WheelPrize"("campaignId");

-- CreateIndex
CREATE UNIQUE INDEX "WheelSpin_code_key" ON "WheelSpin"("code");

-- CreateIndex
CREATE INDEX "WheelSpin_campaignId_createdAt_idx" ON "WheelSpin"("campaignId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "WheelSpin_campaignId_docNumber_key" ON "WheelSpin"("campaignId", "docNumber");

-- CreateIndex
CREATE UNIQUE INDEX "WheelSpin_campaignId_phone_key" ON "WheelSpin"("campaignId", "phone");

-- AddForeignKey
ALTER TABLE "WheelPrize" ADD CONSTRAINT "WheelPrize_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "WheelCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WheelSpin" ADD CONSTRAINT "WheelSpin_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "WheelCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WheelSpin" ADD CONSTRAINT "WheelSpin_prizeId_fkey" FOREIGN KEY ("prizeId") REFERENCES "WheelPrize"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WheelSpin" ADD CONSTRAINT "WheelSpin_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE SET NULL ON UPDATE CASCADE;

