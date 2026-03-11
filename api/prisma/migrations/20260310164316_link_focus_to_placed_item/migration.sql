/*
  Warnings:

  - Added the required column `placedItemId` to the `FocusSession` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "FocusSession" ADD COLUMN     "placedItemId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "FocusSession_placedItemId_idx" ON "FocusSession"("placedItemId");

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_placedItemId_fkey" FOREIGN KEY ("placedItemId") REFERENCES "PlacedItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
