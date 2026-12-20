-- AlterTable
ALTER TABLE "User" ADD COLUMN     "totpRecovery" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "pfApplicable" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "SalarySlip" ADD COLUMN     "bonusInr" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "pfInr" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Destination" (
    "slug" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "custom" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Destination_pkey" PRIMARY KEY ("slug")
);

