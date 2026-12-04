-- CreateEnum
CREATE TYPE "scholarship_provider" AS ENUM ('GOVERNMENT', 'UNIVERSITY', 'NGO', 'PRIVATE');

-- CreateEnum
CREATE TYPE "funding_type" AS ENUM ('FULL_RIDE', 'FULL_TUITION', 'PARTIAL_TUITION', 'STIPEND_ONLY');

-- CreateEnum
CREATE TYPE "intake_semester" AS ENUM ('FALL', 'SPRING');

-- CreateEnum
CREATE TYPE "degree_level" AS ENUM ('BACHELOR', 'MASTER', 'PHD', 'NON_DEGREE');

-- CreateEnum
CREATE TYPE "crawl_status" AS ENUM ('SUCCESS', 'FAILED', 'PARSE_ERROR');

-- CreateEnum
CREATE TYPE "llm_provider" AS ENUM ('GEMINI', 'DEEPSEEK');

-- CreateTable
CREATE TABLE "scholarships" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "provider" "scholarship_provider" NOT NULL,
    "country_code" CHAR(2) NOT NULL,
    "description" TEXT,
    "funding_type" "funding_type" NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "degree_levels" "degree_level"[],
    "covers_tuition" BOOLEAN NOT NULL DEFAULT false,
    "tuition_coverage_percent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "covers_accommodation" BOOLEAN NOT NULL DEFAULT false,
    "monthly_stipend_amount" DECIMAL(14,2),
    "covers_health_insurance" BOOLEAN NOT NULL DEFAULT false,
    "covers_airfare" BOOLEAN NOT NULL DEFAULT false,
    "application_start" DATE,
    "deadline" DATE,
    "intake_year" INTEGER,
    "intake_semester" "intake_semester",
    "requires_nomination" BOOLEAN NOT NULL DEFAULT false,
    "min_gpa" DECIMAL(4,2),
    "gpa_scale" INTEGER,
    "min_ielts" DECIMAL(3,1),
    "min_toefl" INTEGER,
    "source_url" TEXT NOT NULL,
    "source_hash" CHAR(64) NOT NULL,
    "last_crawled_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scholarships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "university_programs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "university_name" TEXT NOT NULL,
    "country_code" CHAR(2) NOT NULL,
    "city" TEXT NOT NULL,
    "program_name" TEXT NOT NULL,
    "degree_level" "degree_level" NOT NULL,
    "duration_months" INTEGER NOT NULL,
    "annual_tuition" DECIMAL(14,2) NOT NULL,
    "tuition_currency" VARCHAR(3) NOT NULL,
    "estimated_annual_living_cost" DECIMAL(14,2) NOT NULL,
    "living_cost_currency" VARCHAR(3) NOT NULL,
    "min_gpa" DECIMAL(4,2),
    "gpa_scale" INTEGER,
    "min_ielts" DECIMAL(3,1),
    "min_toefl" INTEGER,
    "min_work_exp_years" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "university_programs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_program_mappings" (
    "scholarship_id" UUID NOT NULL,
    "program_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scholarship_program_mappings_pkey" PRIMARY KEY ("scholarship_id","program_id")
);

-- CreateTable
CREATE TABLE "crawler_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "target_url" TEXT NOT NULL,
    "status" "crawl_status" NOT NULL,
    "provider_used" "llm_provider",
    "records_ingested" INTEGER NOT NULL DEFAULT 0,
    "content_hash" CHAR(64),
    "error_details" TEXT,
    "run_duration_ms" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crawler_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "scholarships_slug_key" ON "scholarships"("slug");

-- CreateIndex
CREATE INDEX "scholarships_country_code_idx" ON "scholarships"("country_code");

-- CreateIndex
CREATE INDEX "scholarships_funding_type_idx" ON "scholarships"("funding_type");

-- CreateIndex
CREATE INDEX "scholarships_deadline_idx" ON "scholarships"("deadline");

-- CreateIndex
CREATE INDEX "scholarships_source_url_idx" ON "scholarships"("source_url");

-- CreateIndex
CREATE UNIQUE INDEX "university_programs_slug_key" ON "university_programs"("slug");

-- CreateIndex
CREATE INDEX "university_programs_country_code_idx" ON "university_programs"("country_code");

-- CreateIndex
CREATE INDEX "university_programs_degree_level_idx" ON "university_programs"("degree_level");

-- CreateIndex
CREATE INDEX "scholarship_program_mappings_program_id_idx" ON "scholarship_program_mappings"("program_id");

-- CreateIndex
CREATE INDEX "crawler_logs_target_url_created_at_idx" ON "crawler_logs"("target_url", "created_at");

-- CreateIndex
CREATE INDEX "crawler_logs_status_idx" ON "crawler_logs"("status");

-- AddForeignKey
ALTER TABLE "scholarship_program_mappings" ADD CONSTRAINT "scholarship_program_mappings_scholarship_id_fkey" FOREIGN KEY ("scholarship_id") REFERENCES "scholarships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_program_mappings" ADD CONSTRAINT "scholarship_program_mappings_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "university_programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
