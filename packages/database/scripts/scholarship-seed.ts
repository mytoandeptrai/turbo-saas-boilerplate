/**
 * Scholarship intelligence seed data
 *
 * Indicative figures for local development. Program tuition and living costs
 * are estimates; scholarship rows are replaced by the crawler the first time
 * their source page is ingested.
 */
import { createHash } from 'node:crypto'

import type { DegreeLevel, FieldOfStudy, PrismaClient } from '../src/index'

const SEED_HASH = createHash('sha256').update('seed').digest('hex')

interface ProgramSeed {
  slug: string
  universityName: string
  countryCode: string
  city: string
  programName: string
  fieldOfStudy: FieldOfStudy
  degreeLevel: DegreeLevel
  durationMonths: number
  annualTuition: number
  estimatedAnnualLivingCost: number
  currency: string
  minGpa?: number
  gpaScale?: 4 | 10
  minIelts?: number
  minToefl?: number
  minWorkExpYears?: number
}

const PROGRAMS: ProgramSeed[] = [
  // Taiwan
  {
    slug: 'ntu-msc-computer-science',
    universityName: 'National Taiwan University',
    countryCode: 'TW',
    city: 'Taipei',
    programName: 'MSc Computer Science and Information Engineering',
    fieldOfStudy: 'IT',
    degreeLevel: 'MASTER',
    durationMonths: 24,
    annualTuition: 110_000,
    estimatedAnnualLivingCost: 216_000,
    currency: 'TWD',
    minGpa: 3.2,
    gpaScale: 4,
    minIelts: 6.5,
    minToefl: 85,
  },
  {
    slug: 'ntu-bba-business-administration',
    universityName: 'National Taiwan University',
    countryCode: 'TW',
    city: 'Taipei',
    programName: 'BBA Business Administration',
    fieldOfStudy: 'BUSINESS',
    degreeLevel: 'BACHELOR',
    durationMonths: 48,
    annualTuition: 100_000,
    estimatedAnnualLivingCost: 204_000,
    currency: 'TWD',
    minGpa: 8,
    gpaScale: 10,
    minIelts: 6,
  },
  {
    slug: 'nthu-msc-electrical-engineering',
    universityName: 'National Tsing Hua University',
    countryCode: 'TW',
    city: 'Hsinchu',
    programName: 'MSc Electrical Engineering',
    fieldOfStudy: 'ENGINEERING',
    degreeLevel: 'MASTER',
    durationMonths: 24,
    annualTuition: 105_000,
    estimatedAnnualLivingCost: 168_000,
    currency: 'TWD',
    minGpa: 3,
    gpaScale: 4,
    minIelts: 6,
  },
  {
    slug: 'ncku-phd-materials-science',
    universityName: 'National Cheng Kung University',
    countryCode: 'TW',
    city: 'Tainan',
    programName: 'PhD Materials Science and Engineering',
    fieldOfStudy: 'ENGINEERING',
    degreeLevel: 'PHD',
    durationMonths: 48,
    annualTuition: 98_000,
    estimatedAnnualLivingCost: 144_000,
    currency: 'TWD',
    minGpa: 3.3,
    gpaScale: 4,
    minIelts: 6,
  },
  {
    slug: 'nccu-imba',
    universityName: 'National Chengchi University',
    countryCode: 'TW',
    city: 'Taipei',
    programName: 'International MBA',
    fieldOfStudy: 'BUSINESS',
    degreeLevel: 'MASTER',
    durationMonths: 24,
    annualTuition: 250_000,
    estimatedAnnualLivingCost: 216_000,
    currency: 'TWD',
    minGpa: 3,
    gpaScale: 4,
    minIelts: 6.5,
    minWorkExpYears: 2,
  },
  // Hungary
  {
    slug: 'elte-msc-computer-science',
    universityName: 'Eötvös Loránd University',
    countryCode: 'HU',
    city: 'Budapest',
    programName: 'MSc Computer Science',
    fieldOfStudy: 'IT',
    degreeLevel: 'MASTER',
    durationMonths: 24,
    annualTuition: 2_400_000,
    estimatedAnnualLivingCost: 3_000_000,
    currency: 'HUF',
    minGpa: 7,
    gpaScale: 10,
    minIelts: 6,
  },
  {
    slug: 'bme-bsc-mechanical-engineering',
    universityName: 'Budapest University of Technology and Economics',
    countryCode: 'HU',
    city: 'Budapest',
    programName: 'BSc Mechanical Engineering',
    fieldOfStudy: 'ENGINEERING',
    degreeLevel: 'BACHELOR',
    durationMonths: 42,
    annualTuition: 2_500_000,
    estimatedAnnualLivingCost: 3_000_000,
    currency: 'HUF',
    minGpa: 7,
    gpaScale: 10,
    minIelts: 5.5,
  },
  {
    slug: 'debrecen-msc-public-health',
    universityName: 'University of Debrecen',
    countryCode: 'HU',
    city: 'Debrecen',
    programName: 'MSc Public Health',
    fieldOfStudy: 'HEALTH',
    degreeLevel: 'MASTER',
    durationMonths: 18,
    annualTuition: 2_300_000,
    estimatedAnnualLivingCost: 2_300_000,
    currency: 'HUF',
    minGpa: 6.5,
    gpaScale: 10,
    minIelts: 6,
  },
  {
    slug: 'szeged-phd-biology',
    universityName: 'University of Szeged',
    countryCode: 'HU',
    city: 'Szeged',
    programName: 'PhD Biology',
    fieldOfStudy: 'NATURAL_SCIENCES',
    degreeLevel: 'PHD',
    durationMonths: 48,
    annualTuition: 2_800_000,
    estimatedAnnualLivingCost: 2_300_000,
    currency: 'HUF',
    minGpa: 3.2,
    gpaScale: 4,
    minIelts: 6.5,
  },
  // Korea
  {
    slug: 'snu-msc-data-science',
    universityName: 'Seoul National University',
    countryCode: 'KR',
    city: 'Seoul',
    programName: 'MSc Data Science',
    fieldOfStudy: 'IT',
    degreeLevel: 'MASTER',
    durationMonths: 24,
    annualTuition: 8_000_000,
    estimatedAnnualLivingCost: 14_400_000,
    currency: 'KRW',
    minGpa: 3.3,
    gpaScale: 4,
    minIelts: 6.5,
    minToefl: 88,
  },
  {
    slug: 'kaist-ms-electrical-engineering',
    universityName: 'KAIST',
    countryCode: 'KR',
    city: 'Daejeon',
    programName: 'MS Electrical Engineering',
    fieldOfStudy: 'ENGINEERING',
    degreeLevel: 'MASTER',
    durationMonths: 24,
    annualTuition: 9_000_000,
    estimatedAnnualLivingCost: 10_800_000,
    currency: 'KRW',
    minGpa: 3.5,
    gpaScale: 4,
    minIelts: 6.5,
    minToefl: 83,
  },
  {
    slug: 'yonsei-ba-international-studies',
    universityName: 'Yonsei University',
    countryCode: 'KR',
    city: 'Seoul',
    programName: 'BA International Studies',
    fieldOfStudy: 'SOCIAL_SCIENCES',
    degreeLevel: 'BACHELOR',
    durationMonths: 48,
    annualTuition: 14_500_000,
    estimatedAnnualLivingCost: 15_600_000,
    currency: 'KRW',
    minGpa: 8.5,
    gpaScale: 10,
    minIelts: 6.5,
  },
  {
    slug: 'pusan-phd-mechanical-engineering',
    universityName: 'Pusan National University',
    countryCode: 'KR',
    city: 'Busan',
    programName: 'PhD Mechanical Engineering',
    fieldOfStudy: 'ENGINEERING',
    degreeLevel: 'PHD',
    durationMonths: 48,
    annualTuition: 6_000_000,
    estimatedAnnualLivingCost: 10_200_000,
    currency: 'KRW',
    minGpa: 3,
    gpaScale: 4,
    minIelts: 5.5,
  },
  // Self-funded comparison points
  {
    slug: 'tum-msc-informatics',
    universityName: 'Technical University of Munich',
    countryCode: 'DE',
    city: 'Munich',
    programName: 'MSc Informatics',
    fieldOfStudy: 'IT',
    degreeLevel: 'MASTER',
    durationMonths: 24,
    annualTuition: 8000,
    estimatedAnnualLivingCost: 14_400,
    currency: 'EUR',
    minGpa: 3.3,
    gpaScale: 4,
    minIelts: 6.5,
    minToefl: 88,
  },
  {
    slug: 'unimelb-master-information-technology',
    universityName: 'University of Melbourne',
    countryCode: 'AU',
    city: 'Melbourne',
    programName: 'Master of Information Technology',
    fieldOfStudy: 'IT',
    degreeLevel: 'MASTER',
    durationMonths: 24,
    annualTuition: 52_000,
    estimatedAnnualLivingCost: 30_000,
    currency: 'AUD',
    minGpa: 7,
    gpaScale: 10,
    minIelts: 6.5,
    minToefl: 79,
  },
]

const SCHOLARSHIPS = [
  {
    slug: 'taiwan-moe-scholarship',
    title: 'Taiwan MOE Scholarship',
    provider: 'GOVERNMENT',
    countryCode: 'TW',
    description:
      'Ministry of Education scholarship for degree studies in Taiwan: tuition waiver up to a per-semester cap plus a monthly stipend.',
    fundingType: 'FULL_RIDE',
    currency: 'TWD',
    degreeLevels: ['BACHELOR', 'MASTER', 'PHD'],
    coversTuition: true,
    tuitionCoveragePercent: 100,
    // NT$40,000 per semester, two semesters a year
    annualTuitionWaiverCap: 80_000,
    monthlyStipendAmount: 15_000,
    monthlyStipendByDegree: { BACHELOR: 15_000, MASTER: 20_000, PHD: 20_000 },
    applicationStart: new Date('2027-02-01'),
    deadline: new Date('2027-03-31'),
    intakeYear: 2027,
    intakeSemester: 'FALL',
    minGpa: 3,
    gpaScale: 4,
    sourceUrl: 'https://english.moe.gov.tw/cp-24-16833-23C09-1.html',
  },
  {
    slug: 'stipendium-hungaricum',
    title: 'Stipendium Hungaricum',
    provider: 'GOVERNMENT',
    countryCode: 'HU',
    description:
      'Hungarian government scholarship: tuition-free education, monthly stipend, accommodation contribution and medical insurance.',
    fundingType: 'FULL_RIDE',
    currency: 'HUF',
    degreeLevels: ['BACHELOR', 'MASTER', 'PHD'],
    coversTuition: true,
    tuitionCoveragePercent: 100,
    coversAccommodation: true,
    monthlyStipendAmount: 43_700,
    coversHealthInsurance: true,
    applicationStart: new Date('2026-11-15'),
    deadline: new Date('2027-01-15'),
    intakeYear: 2027,
    intakeSemester: 'FALL',
    requiresNomination: true,
    sourceUrl: 'https://stipendiumhungaricum.hu/apply/',
  },
  {
    slug: 'global-korea-scholarship',
    title: 'Global Korea Scholarship',
    provider: 'GOVERNMENT',
    countryCode: 'KR',
    description:
      'Korean government scholarship (GKS): full tuition, monthly allowance, airfare, medical insurance and a year of Korean language training.',
    fundingType: 'FULL_RIDE',
    currency: 'KRW',
    degreeLevels: ['BACHELOR', 'MASTER', 'PHD'],
    coversTuition: true,
    tuitionCoveragePercent: 100,
    monthlyStipendAmount: 1_000_000,
    coversHealthInsurance: true,
    coversAirfare: true,
    applicationStart: new Date('2027-02-01'),
    deadline: new Date('2027-03-15'),
    intakeYear: 2027,
    intakeSemester: 'FALL',
    requiresNomination: true,
    minGpa: 2.64,
    gpaScale: 4,
    sourceUrl: 'https://www.studyinkorea.go.kr/en/plan/scholarship.do?tab=gks-tab1',
  },
] as const

export async function seedScholarships(prisma: PrismaClient): Promise<void> {
  for (const { currency, ...program } of PROGRAMS) {
    const data = { ...program, tuitionCurrency: currency, livingCostCurrency: currency }
    await prisma.universityProgram.upsert({
      where: { slug: program.slug },
      create: data,
      update: data,
    })
  }
  console.log(`✅ ${PROGRAMS.length} university programs seeded`)

  for (const scholarship of SCHOLARSHIPS) {
    const existing = await prisma.scholarship.count({
      where: { sourceUrl: scholarship.sourceUrl },
    })
    if (existing > 0) {
      // Rows seeded before these terms existed still need them for net cost
      if ('annualTuitionWaiverCap' in scholarship) {
        await prisma.scholarship.updateMany({
          // Crawled rows keep what the crawler extracted
          where: {
            sourceUrl: scholarship.sourceUrl,
            sourceHash: SEED_HASH,
            annualTuitionWaiverCap: null,
          },
          data: {
            annualTuitionWaiverCap: scholarship.annualTuitionWaiverCap,
            monthlyStipendByDegree: scholarship.monthlyStipendByDegree,
          },
        })
      }
      console.log(`✅ ${scholarship.title} already present, skipping`)
      continue
    }
    const programs = await prisma.universityProgram.findMany({
      where: {
        countryCode: scholarship.countryCode,
        degreeLevel: { in: [...scholarship.degreeLevels] },
      },
      select: { id: true },
    })
    await prisma.scholarship.create({
      data: {
        ...scholarship,
        degreeLevels: [...scholarship.degreeLevels],
        sourceHash: SEED_HASH,
        lastCrawledAt: new Date(),
        programs: { create: programs.map(({ id }) => ({ programId: id })) },
      },
    })
    console.log(`✅ ${scholarship.title} seeded with ${programs.length} programs`)
  }
}
