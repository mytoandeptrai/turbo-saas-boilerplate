-- AlterTable
ALTER TABLE "scholarships" ADD COLUMN     "annual_tuition_waiver_cap" DECIMAL(14,2),
ADD COLUMN     "monthly_stipend_by_degree" JSONB NOT NULL DEFAULT '{}';
