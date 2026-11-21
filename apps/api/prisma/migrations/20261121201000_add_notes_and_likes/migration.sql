-- AlterTable
ALTER TABLE "menu_items" ADD COLUMN "likes_count" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "order_items" ADD COLUMN "notes" TEXT;
