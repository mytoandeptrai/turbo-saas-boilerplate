-- CreateEnum
CREATE TYPE "labor_program_type" AS ENUM ('GOVERNMENT', 'PRIVATE');

-- CreateEnum
CREATE TYPE "labor_source_type" AS ENUM ('OFFICIAL', 'THIRD_PARTY');

-- CreateEnum
CREATE TYPE "labor_agency_status" AS ENUM ('LISTED', 'REMOVED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "crawl_source" ADD VALUE 'LABOR_PROGRAMS';
ALTER TYPE "crawl_source" ADD VALUE 'LABOR_JOB_ORDERS';
ALTER TYPE "crawl_source" ADD VALUE 'LABOR_AGENCIES';

-- CreateTable
CREATE TABLE "labor_programs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "country" VARCHAR(2) NOT NULL,
    "name" TEXT NOT NULL,
    "program_type" "labor_program_type" NOT NULL,
    "industries" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "min_age" INTEGER,
    "max_age" INTEGER,
    "education_min" TEXT,
    "language_requirement" TEXT,
    "salary" TEXT,
    "cost" TEXT,
    "contract_duration" TEXT,
    "operator" TEXT,
    "source_url" TEXT NOT NULL,
    "source_type" "labor_source_type" NOT NULL,
    "summary_md" TEXT NOT NULL DEFAULT '',
    "steps" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "last_crawled_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "labor_programs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "labor_job_orders" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "source_url" TEXT NOT NULL,
    "source_name" TEXT NOT NULL,
    "source_type" "labor_source_type" NOT NULL,
    "title" TEXT NOT NULL,
    "country" VARCHAR(2) NOT NULL,
    "industry" TEXT,
    "location" TEXT,
    "openings" INTEGER,
    "salary" TEXT,
    "min_age" INTEGER,
    "max_age" INTEGER,
    "gender" TEXT,
    "contract_duration" TEXT,
    "employer" TEXT,
    "agency_name" TEXT,
    "deadline" DATE,
    "interview_date" DATE,
    "summary" TEXT NOT NULL DEFAULT '',
    "last_crawled_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "labor_job_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "labor_agencies" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "registry_number" TEXT NOT NULL,
    "registry" TEXT NOT NULL,
    "country" VARCHAR(2) NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "website" TEXT,
    "status" "labor_agency_status" NOT NULL,
    "approved_on" DATE,
    "removed_on" DATE,
    "source_url" TEXT NOT NULL,
    "last_verified_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "labor_agencies_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "labor_programs_slug_key" ON "labor_programs"("slug");

-- CreateIndex
CREATE INDEX "labor_programs_country_idx" ON "labor_programs"("country");

-- CreateIndex
CREATE UNIQUE INDEX "labor_job_orders_source_url_key" ON "labor_job_orders"("source_url");

-- CreateIndex
CREATE INDEX "labor_job_orders_country_idx" ON "labor_job_orders"("country");

-- CreateIndex
CREATE INDEX "labor_job_orders_deadline_idx" ON "labor_job_orders"("deadline");

-- CreateIndex
CREATE UNIQUE INDEX "labor_agencies_registry_number_key" ON "labor_agencies"("registry_number");

-- CreateIndex
CREATE INDEX "labor_agencies_status_idx" ON "labor_agencies"("status");
