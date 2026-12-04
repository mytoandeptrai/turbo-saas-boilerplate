-- AlterTable
ALTER TABLE "scholarships" ADD COLUMN     "min_work_exp_years" DECIMAL(3,1),
ADD COLUMN     "values_work_experience" BOOLEAN NOT NULL DEFAULT false;
