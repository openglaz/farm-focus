/*
  Warnings:

  - You are about to drop the column `placedItemId` on the `FocusSession` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "FocusSession" DROP CONSTRAINT "FocusSession_placedItemId_fkey";

-- DropForeignKey
ALTER TABLE "FocusSession" DROP CONSTRAINT "FocusSession_userId_fkey";

-- AlterTable
ALTER TABLE "FocusSession" DROP COLUMN "placedItemId";

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "focusSecondsTotal" INTEGER NOT NULL DEFAULT 0;

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
