-- AlterTable
ALTER TABLE "products" ADD COLUMN     "directions_for_use" TEXT,
ADD COLUMN     "faq" JSONB,
ADD COLUMN     "uses_and_benefits" TEXT;
