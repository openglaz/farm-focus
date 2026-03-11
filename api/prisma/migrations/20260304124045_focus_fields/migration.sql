/*
  Warnings:

  - You are about to drop the column `awardedSeconds` on the `FocusSession` table. All the data in the column will be lost.
  - You are about to drop the column `plannedSeconds` on the `FocusSession` table. All the data in the column will be lost.
  - The `status` column on the `FocusSession` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Added the required column `durationMinutes` to the `FocusSession` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "FocusSessionStatus" AS ENUM ('ACTIVE', 'FINISHED', 'CANCELLED');

-- DropForeignKey
ALTER TABLE "FocusSession" DROP CONSTRAINT "FocusSession_placedItemId_fkey";

-- DropForeignKey
ALTER TABLE "FocusSession" DROP CONSTRAINT "FocusSession_userId_fkey";

-- DropIndex
DROP INDEX "FocusSession_placedItemId_idx";

-- AlterTable
ALTER TABLE "FocusSession" DROP COLUMN "awardedSeconds",
DROP COLUMN "plannedSeconds",
ADD COLUMN     "durationMinutes" INTEGER NOT NULL,
DROP COLUMN "status",
ADD COLUMN     "status" "FocusSessionStatus" NOT NULL DEFAULT 'ACTIVE',
ALTER COLUMN "placedItemId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_placedItemId_fkey" FOREIGN KEY ("placedItemId") REFERENCES "PlacedItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
