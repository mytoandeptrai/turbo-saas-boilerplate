-- CreateEnum
CREATE TYPE "crawl_source" AS ENUM ('SCHOLARS4DEV', 'GOV_SEEDS', 'VISA_FEEDS', 'ALL');

-- AlterEnum
ALTER TYPE "crawl_status" ADD VALUE 'RUNNING';

-- AlterTable
ALTER TABLE "crawler_logs" ADD COLUMN     "pages_processed" INTEGER,
ADD COLUMN     "pages_total" INTEGER,
ADD COLUMN     "source" "crawl_source";
