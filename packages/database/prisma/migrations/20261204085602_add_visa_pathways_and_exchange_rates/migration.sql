-- CreateEnum
CREATE TYPE "visa_category" AS ENUM ('WORKING_HOLIDAY', 'SKILLED_WORKER', 'JOB_SEEKER', 'INVESTMENT', 'GRADUATE_WORK');

-- CreateEnum
CREATE TYPE "visa_pathway_status" AS ENUM ('OPEN', 'CLOSED', 'UPCOMING', 'BALLOT_SYSTEM');

-- CreateTable
CREATE TABLE "exchange_rates" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "from_currency" VARCHAR(3) NOT NULL,
    "to_currency" VARCHAR(3) NOT NULL DEFAULT 'VND',
    "rate" DECIMAL(18,6) NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "exchange_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "visa_pathways" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "country" VARCHAR(2) NOT NULL,
    "visa_subclass" TEXT NOT NULL,
    "category" "visa_category" NOT NULL,
    "min_age" INTEGER,
    "max_age" INTEGER,
    "education_min" TEXT,
    "english_requirement" TEXT,
    "financial_proof_min_vnd" DECIMAL(18,2) NOT NULL,
    "quota_per_year" INTEGER,
    "status" "visa_pathway_status" NOT NULL,
    "official_url" TEXT NOT NULL,
    "summary_md" TEXT NOT NULL,
    "raw_metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "visa_pathways_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "exchange_rates_from_to_key" ON "exchange_rates"("from_currency", "to_currency");

-- CreateIndex
CREATE INDEX "visa_pathways_category_idx" ON "visa_pathways"("category");

-- CreateIndex
CREATE INDEX "visa_pathways_status_idx" ON "visa_pathways"("status");

-- CreateIndex
CREATE UNIQUE INDEX "visa_pathways_country_visa_subclass_key" ON "visa_pathways"("country", "visa_subclass");
