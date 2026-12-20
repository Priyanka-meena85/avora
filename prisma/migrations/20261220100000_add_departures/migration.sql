-- CreateTable
CREATE TABLE "Departure" (
    "id" TEXT NOT NULL,
    "packageSlug" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "seats" INTEGER,
    "priceInr" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Departure_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Departure_packageSlug_date_idx" ON "Departure"("packageSlug", "date");

-- CreateIndex
CREATE UNIQUE INDEX "Departure_packageSlug_date_key" ON "Departure"("packageSlug", "date");
