-- CreateEnum
CREATE TYPE "field_of_study" AS ENUM ('IT', 'ENGINEERING', 'BUSINESS', 'NATURAL_SCIENCES', 'HEALTH', 'SOCIAL_SCIENCES', 'ARTS', 'LAW', 'EDUCATION', 'AGRICULTURE_ENVIRONMENT');

-- AlterTable
ALTER TABLE "scholarships" ADD COLUMN     "fields_of_study" "field_of_study"[] DEFAULT ARRAY[]::"field_of_study"[];

-- AlterTable
ALTER TABLE "university_programs" ADD COLUMN     "field_of_study" "field_of_study";
