/**
 * Exchange rates, visa pathways and Western institution cost structures
 *
 * Indicative figures for local development, not legal or financial advice.
 * Visa rows are replaced by the crawler when their official page is ingested;
 * tuition figures are the midpoint of the published international range and
 * the merit scholarship is a typical award, not a guaranteed one.
 */
import { createHash } from 'node:crypto'

import { VISA_GUIDES } from './visa-guides'

import type {
  DegreeLevel,
  FieldOfStudy,
  Prisma,
  PrismaClient,
  VisaCategory,
  VisaPathwayStatus,
} from '../src/index'

const SEED_HASH = createHash('sha256').update('seed').digest('hex')

/** VND for one unit of the currency */
const EXCHANGE_RATES_VND: Record<string, number> = {
  USD: 26_000,
  EUR: 30_000,
  GBP: 35_000,
  AUD: 17_500,
  NZD: 15_500,
  CAD: 19_000,
  SEK: 2700,
  JPY: 170,
  KRW: 18,
  TWD: 820,
  HUF: 78,
  CNY: 3650,
  SGD: 20_000,
}

interface VisaPathwaySeed {
  country: string
  visaSubclass: string
  category: VisaCategory
  minAge?: number
  maxAge?: number
  educationMin?: string
  englishRequirement?: string
  financialProof: { amount: number; currency: string }
  quotaPerYear?: number
  status: VisaPathwayStatus
  officialUrl: string
  summaryMd: string
  rawMetadata: Record<string, unknown>
}

const VISA_PATHWAYS: VisaPathwaySeed[] = [
  {
    country: 'AU',
    visaSubclass: '462 - Work and Holiday',
    category: 'WORKING_HOLIDAY',
    minAge: 18,
    maxAge: 30,
    educationMin: 'Tertiary / At least 2 years of undergraduate university study',
    englishRequirement: 'IELTS 4.5+ or PTE 30+',
    financialProof: { amount: 5000, currency: 'AUD' },
    quotaPerYear: 1500,
    status: 'BALLOT_SYSTEM',
    officialUrl:
      'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-462',
    summaryMd: [
      'Stay up to 12 months, work to fund the trip and study for up to 4 months.',
      '',
      '**Realistic steps**',
      '1. Register for the pre-application ballot when it opens (small registration fee, random selection).',
      '2. If selected, lodge the visa application within the stated period.',
      '3. Provide proof of funds, education, English and health/character checks.',
      '',
      'Selection is random: no agency can secure or speed up a ballot place.',
    ].join('\n'),
    rawMetadata: { processingSteps: ['Ballot registration', 'Selection', 'Visa application'] },
  },
  {
    country: 'AU',
    visaSubclass: 'Subclass 482 - Skills in Demand',
    category: 'SKILLED_WORKER',
    educationMin:
      'Qualification and at least 1 year of work experience in the nominated occupation',
    englishRequirement: 'IELTS 5.0+ (at least 4.5 in each band) or PTE 36+',
    financialProof: { amount: 0, currency: 'AUD' },
    status: 'OPEN',
    officialUrl:
      'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skills-in-demand-visa-subclass-482',
    summaryMd: [
      'Employer-sponsored temporary skilled visa for occupations on the skilled lists.',
      '',
      '**Realistic steps**',
      '1. Find an approved Australian sponsor willing to nominate you.',
      '2. The employer lodges the nomination; you lodge the visa application.',
      '3. Skills assessment where the occupation requires one.',
      '',
      'A genuine job offer from an approved sponsor is mandatory: paying for a "sponsorship" is illegal.',
    ].join('\n'),
    rawMetadata: { requiresEmployerSponsor: true },
  },
  {
    country: 'NZ',
    visaSubclass: 'Vietnam Working Holiday Visa',
    category: 'WORKING_HOLIDAY',
    minAge: 18,
    maxAge: 30,
    educationMin: "Bachelor's degree with at least 3 years of full-time study",
    englishRequirement: 'IELTS 4.5+',
    financialProof: { amount: 4200, currency: 'NZD' },
    quotaPerYear: 100,
    status: 'CLOSED',
    officialUrl: 'https://www.immigration.govt.nz/visas/vietnam-working-holiday-visa/',
    summaryMd: [
      'Travel and work in New Zealand for up to 12 months.',
      '',
      '**Realistic steps**',
      '1. Create an Immigration NZ account before the yearly opening date.',
      '2. Apply online the moment places open: they are first come, first served and fill within minutes.',
      '3. Complete medical and police certificates once the application is accepted.',
      '',
      'Only 100 places a year: plan on several attempts.',
    ].join('\n'),
    rawMetadata: { allocation: 'First come, first served' },
  },
  {
    country: 'NZ',
    visaSubclass: 'Post Study Work Visa',
    category: 'GRADUATE_WORK',
    educationMin: 'An eligible New Zealand qualification completed in New Zealand',
    financialProof: { amount: 5000, currency: 'NZD' },
    status: 'OPEN',
    officialUrl: 'https://www.immigration.govt.nz/visas/post-study-work-visa/',
    summaryMd: [
      'Work for any employer for up to 3 years after graduating in New Zealand, depending on the qualification.',
      '',
      '**Realistic steps**',
      '1. Complete an eligible qualification while holding a student visa.',
      '2. Apply within the allowed period after the student visa ends.',
      '',
      'Total cost includes the degree itself: compare it against the net cost of study first.',
    ].join('\n'),
    rawMetadata: { requiresLocalQualification: true },
  },
  {
    country: 'DE',
    visaSubclass: 'Chancenkarte - Opportunity Card',
    category: 'JOB_SEEKER',
    educationMin:
      'Degree or at least 2 years of vocational training recognised in the country of origin',
    englishRequirement: 'English B2 (about IELTS 5.5) or German A1',
    financialProof: { amount: 13_092, currency: 'EUR' },
    status: 'OPEN',
    officialUrl:
      'https://www.make-it-in-germany.com/en/visa-residence/types/job-search-opportunity-card',
    summaryMd: [
      'Stay up to 12 months to look for skilled work; part-time work of up to 20 hours a week is allowed.',
      '',
      '**Realistic steps**',
      '1. Have the qualification assessed (anabin / ZAB statement of comparability).',
      '2. Reach at least 6 points for language, experience, age and ties to Germany, unless fully recognised as a skilled worker.',
      '3. Show a blocked account or a declaration of commitment covering the stay.',
      '4. Apply at the German mission in Vietnam.',
      '',
      'It is a job-search permit, not a job: budget for a full year without guaranteed income.',
    ].join('\n'),
    rawMetadata: {
      pointsRequired: 6,
      blockedAccountMonthlyEur: 1091,
      financialProofAlternative:
        'a declaration of commitment (Verpflichtungserklärung) from a sponsor living in Germany',
    },
  },
]

interface InstitutionSeed {
  slug: string
  universityName: string
  countryCode: string
  city: string
  programName: string
  fieldOfStudy: FieldOfStudy
  degreeLevel: DegreeLevel
  durationMonths: number
  /** Published international tuition range per year */
  tuitionRange: [number, number]
  estimatedAnnualLivingCost: number
  currency: string
  minGpa: number
  minIelts: number
  /** Typical international merit award as a share of tuition */
  meritScholarship: { title: string; tuitionCoveragePercent: number; sourceUrl: string }
}

const INSTITUTIONS: InstitutionSeed[] = [
  {
    slug: 'asu-ms-computer-science',
    universityName: 'Arizona State University',
    countryCode: 'US',
    city: 'Tempe',
    programName: 'MS Computer Science',
    fieldOfStudy: 'IT',
    degreeLevel: 'MASTER',
    durationMonths: 24,
    tuitionRange: [32_000, 36_000],
    estimatedAnnualLivingCost: 18_000,
    currency: 'USD',
    minGpa: 3,
    minIelts: 6.5,
    meritScholarship: {
      title: 'ASU Graduate Merit Award (typical)',
      tuitionCoveragePercent: 20,
      sourceUrl: 'https://graduate.asu.edu/current-students/funding-opportunities',
    },
  },
  {
    slug: 'usf-bs-business-analytics',
    universityName: 'University of South Florida',
    countryCode: 'US',
    city: 'Tampa',
    programName: 'BS Business Analytics',
    fieldOfStudy: 'BUSINESS',
    degreeLevel: 'BACHELOR',
    durationMonths: 48,
    tuitionRange: [17_000, 19_000],
    estimatedAnnualLivingCost: 16_000,
    currency: 'USD',
    minGpa: 3,
    minIelts: 6.5,
    meritScholarship: {
      title: 'USF Green and Gold International Scholarship (typical)',
      tuitionCoveragePercent: 35,
      sourceUrl: 'https://www.usf.edu/admissions/international/scholarships-financial-aid/',
    },
  },
  {
    slug: 'sheffield-msc-data-science',
    universityName: 'University of Sheffield',
    countryCode: 'GB',
    city: 'Sheffield',
    programName: 'MSc Data Science',
    fieldOfStudy: 'IT',
    degreeLevel: 'MASTER',
    durationMonths: 12,
    tuitionRange: [28_000, 32_000],
    estimatedAnnualLivingCost: 13_000,
    currency: 'GBP',
    minGpa: 3,
    minIelts: 6.5,
    meritScholarship: {
      title: 'Sheffield International Postgraduate Taught Merit Scholarship (typical)',
      tuitionCoveragePercent: 15,
      sourceUrl: 'https://www.sheffield.ac.uk/international/fees-and-funding/scholarships',
    },
  },
  {
    slug: 'nottingham-bsc-economics',
    universityName: 'University of Nottingham',
    countryCode: 'GB',
    city: 'Nottingham',
    programName: 'BSc Economics',
    fieldOfStudy: 'BUSINESS',
    degreeLevel: 'BACHELOR',
    durationMonths: 36,
    tuitionRange: [22_000, 26_000],
    estimatedAnnualLivingCost: 12_500,
    currency: 'GBP',
    minGpa: 3.2,
    minIelts: 6.5,
    meritScholarship: {
      title: 'Nottingham Undergraduate Excellence Award (typical)',
      tuitionCoveragePercent: 25,
      sourceUrl:
        'https://www.nottingham.ac.uk/studywithus/international-applicants/scholarships-fees-and-finance/',
    },
  },
  {
    slug: 'ualberta-msc-computing-science',
    universityName: 'University of Alberta',
    countryCode: 'CA',
    city: 'Edmonton',
    programName: 'MSc Computing Science',
    fieldOfStudy: 'IT',
    degreeLevel: 'MASTER',
    durationMonths: 24,
    tuitionRange: [9000, 13_000],
    estimatedAnnualLivingCost: 17_000,
    currency: 'CAD',
    minGpa: 3.3,
    minIelts: 6.5,
    meritScholarship: {
      title: 'Alberta Graduate Excellence Scholarship (typical)',
      tuitionCoveragePercent: 50,
      sourceUrl: 'https://www.ualberta.ca/en/graduate-studies/awards-and-funding/',
    },
  },
  {
    slug: 'yorku-bba-business',
    universityName: 'York University',
    countryCode: 'CA',
    city: 'Toronto',
    programName: 'BBA Business Administration',
    fieldOfStudy: 'BUSINESS',
    degreeLevel: 'BACHELOR',
    durationMonths: 48,
    tuitionRange: [36_000, 40_000],
    estimatedAnnualLivingCost: 20_000,
    currency: 'CAD',
    minGpa: 3.2,
    minIelts: 6.5,
    meritScholarship: {
      title: 'York International Entrance Scholarship (typical)',
      tuitionCoveragePercent: 15,
      sourceUrl: 'https://futurestudents.yorku.ca/funding/scholarships',
    },
  },
  {
    slug: 'deakin-master-information-technology',
    universityName: 'Deakin University',
    countryCode: 'AU',
    city: 'Melbourne',
    programName: 'Master of Information Technology',
    fieldOfStudy: 'IT',
    degreeLevel: 'MASTER',
    durationMonths: 24,
    tuitionRange: [38_000, 42_000],
    estimatedAnnualLivingCost: 29_000,
    currency: 'AUD',
    minGpa: 2.8,
    minIelts: 6.5,
    meritScholarship: {
      title: 'Deakin International Scholarship (typical)',
      tuitionCoveragePercent: 25,
      sourceUrl: 'https://www.deakin.edu.au/study/fees-and-scholarships/scholarships',
    },
  },
  {
    slug: 'uts-bachelor-engineering',
    universityName: 'University of Technology Sydney',
    countryCode: 'AU',
    city: 'Sydney',
    programName: 'Bachelor of Engineering (Honours)',
    fieldOfStudy: 'ENGINEERING',
    degreeLevel: 'BACHELOR',
    durationMonths: 48,
    tuitionRange: [44_000, 50_000],
    estimatedAnnualLivingCost: 30_000,
    currency: 'AUD',
    minGpa: 3,
    minIelts: 6.5,
    meritScholarship: {
      title: 'UTS Undergraduate Academic Excellence International Scholarship (typical)',
      tuitionCoveragePercent: 25,
      sourceUrl: 'https://www.uts.edu.au/study/international/essential-information/scholarships',
    },
  },
]

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '')
}

export async function seedGlobalPathways(prisma: PrismaClient): Promise<void> {
  for (const [fromCurrency, rate] of Object.entries(EXCHANGE_RATES_VND)) {
    await prisma.exchangeRate.upsert({
      where: { fromCurrency_toCurrency: { fromCurrency, toCurrency: 'VND' } },
      create: { fromCurrency, toCurrency: 'VND', rate },
      update: {},
    })
  }
  console.log(`✅ ${Object.keys(EXCHANGE_RATES_VND).length} exchange rates seeded`)

  for (const { financialProof, ...pathway } of VISA_PATHWAYS) {
    const existing = await prisma.visaPathway.findFirst({
      where: { country: pathway.country, visaSubclass: pathway.visaSubclass },
      select: { id: true, rawMetadata: true },
    })
    const guide = VISA_GUIDES[`${pathway.country}:${pathway.visaSubclass}`]
    if (existing) {
      // Rows seeded before the alternative existed still need it for matching.
      // The guide is hand-written, so the seed always holds its latest version.
      const stored = existing.rawMetadata as Record<string, unknown> | null
      const alternative = (pathway.rawMetadata as Record<string, unknown>).financialProofAlternative
      const rawMetadata = {
        ...stored,
        ...(alternative && !stored?.financialProofAlternative
          ? { financialProofAlternative: alternative }
          : {}),
        ...(guide && { guide }),
      }
      await prisma.visaPathway.update({
        where: { id: existing.id },
        data: { rawMetadata: rawMetadata as Prisma.InputJsonObject },
      })
      continue
    }
    await prisma.visaPathway.create({
      data: {
        ...pathway,
        financialProofMinVnd:
          financialProof.amount * (EXCHANGE_RATES_VND[financialProof.currency] ?? 0),
        rawMetadata: {
          ...pathway.rawMetadata,
          financialProof,
          source: 'seed',
          ...(guide && { guide }),
        } as unknown as Prisma.InputJsonObject,
      },
    })
  }
  console.log(`✅ ${VISA_PATHWAYS.length} visa pathways seeded`)

  // Crawled pathways are not created here; attach their guides to existing rows.
  const seededKeys = new Set(VISA_PATHWAYS.map((p) => `${p.country}:${p.visaSubclass}`))
  let crawledGuides = 0
  for (const [key, guide] of Object.entries(VISA_GUIDES)) {
    if (seededKeys.has(key)) continue
    const separator = key.indexOf(':')
    const existing = await prisma.visaPathway.findFirst({
      where: { country: key.slice(0, separator), visaSubclass: key.slice(separator + 1) },
      select: { id: true, rawMetadata: true },
    })
    if (!existing) continue
    const stored = existing.rawMetadata as Record<string, unknown> | null
    await prisma.visaPathway.update({
      where: { id: existing.id },
      data: { rawMetadata: { ...stored, guide } as unknown as Prisma.InputJsonObject },
    })
    crawledGuides += 1
  }
  console.log(`✅ ${crawledGuides} guides attached to crawled visa pathways`)

  for (const institution of INSTITUTIONS) {
    const { tuitionRange, currency, meritScholarship, ...program } = institution
    const data = {
      ...program,
      annualTuition: (tuitionRange[0] + tuitionRange[1]) / 2,
      tuitionCurrency: currency,
      livingCostCurrency: currency,
      gpaScale: 4,
    }
    const { id: programId } = await prisma.universityProgram.upsert({
      where: { slug: program.slug },
      create: data,
      update: data,
    })

    const slug = slugify(meritScholarship.title)
    if ((await prisma.scholarship.count({ where: { slug } })) > 0) continue
    await prisma.scholarship.create({
      data: {
        slug,
        title: meritScholarship.title,
        provider: 'UNIVERSITY',
        countryCode: program.countryCode,
        description: `Average international merit award at ${program.universityName}; tuition there ranges from ${tuitionRange[0]} to ${tuitionRange[1]} ${currency} a year.`,
        fundingType: 'PARTIAL_TUITION',
        currency,
        degreeLevels: [program.degreeLevel],
        coversTuition: true,
        tuitionCoveragePercent: meritScholarship.tuitionCoveragePercent,
        sourceUrl: meritScholarship.sourceUrl,
        sourceHash: SEED_HASH,
        lastCrawledAt: new Date(),
        programs: { create: [{ programId }] },
      },
    })
  }
  console.log(`✅ ${INSTITUTIONS.length} institution cost structures seeded`)
}
