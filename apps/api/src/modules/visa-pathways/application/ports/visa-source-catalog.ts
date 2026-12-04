import { VisaCategory } from '@/modules/visa-pathways/domain/enums/visa-category.enum'

export interface VisaSource {
  url: string
  /** ISO 3166-1 alpha-2 */
  country: string
  /** Canonical name, so a re-crawl always updates the same record */
  visaSubclass: string
  category: VisaCategory
  /** Government page to send applicants to, when `url` is a third-party guide */
  officialUrl?: string
  /** The page describes how to apply at one post abroad, so its steps do not carry over */
  stepsAreLocal?: boolean
}

/**
 * Pages of the tracked visa pathways: official government pages where they
 * can be fetched, a third-party guide where the government site blocks crawlers.
 */
export const VISA_SOURCES: readonly VisaSource[] = [
  {
    url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-462',
    country: 'AU',
    visaSubclass: '462 - Work and Holiday',
    category: VisaCategory.WORKING_HOLIDAY,
  },
  {
    url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skills-in-demand-visa-subclass-482',
    country: 'AU',
    visaSubclass: 'Subclass 482 - Skills in Demand',
    category: VisaCategory.SKILLED_WORKER,
  },
  {
    url: 'https://www.immigration.govt.nz/visas/vietnam-working-holiday-visa/',
    country: 'NZ',
    visaSubclass: 'Vietnam Working Holiday Visa',
    category: VisaCategory.WORKING_HOLIDAY,
  },
  {
    url: 'https://www.immigration.govt.nz/visas/post-study-work-visa/',
    country: 'NZ',
    visaSubclass: 'Post Study Work Visa',
    category: VisaCategory.GRADUATE_WORK,
  },
  {
    url: 'https://www.make-it-in-germany.com/en/visa-residence/types/job-search-opportunity-card',
    country: 'DE',
    visaSubclass: 'Chancenkarte - Opportunity Card',
    category: VisaCategory.JOB_SEEKER,
  },
  {
    url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/after-graduation/about.html',
    country: 'CA',
    visaSubclass: 'Post-Graduation Work Permit (PGWP)',
    category: VisaCategory.GRADUATE_WORK,
  },
  {
    url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/who-can-apply/federal-skilled-workers.html',
    country: 'CA',
    visaSubclass: 'Express Entry - Federal Skilled Worker',
    category: VisaCategory.SKILLED_WORKER,
  },
  {
    url: 'https://www.moj.go.jp/isa/applications/ssw/index.html',
    country: 'JP',
    visaSubclass: 'Specified Skilled Worker (SSW)',
    category: VisaCategory.SKILLED_WORKER,
  },
  {
    url: 'https://www.moj.go.jp/isa/applications/status/gijinkoku.html',
    country: 'JP',
    visaSubclass: 'Engineer / Specialist in Humanities / International Services',
    category: VisaCategory.SKILLED_WORKER,
  },
  {
    url: 'https://www.moj.go.jp/isa/applications/status/designatedactivities51.html',
    country: 'JP',
    visaSubclass: 'J-Find - Future Creation Individual',
    category: VisaCategory.JOB_SEEKER,
  },
  {
    url: 'https://www.gov.uk/graduate-visa',
    country: 'GB',
    visaSubclass: 'Graduate visa',
    category: VisaCategory.GRADUATE_WORK,
  },
  {
    url: 'https://www.gov.uk/skilled-worker-visa',
    country: 'GB',
    visaSubclass: 'Skilled Worker visa',
    category: VisaCategory.SKILLED_WORKER,
  },
  {
    url: 'https://www.make-it-in-germany.com/en/visa-residence/types/eu-blue-card',
    country: 'DE',
    visaSubclass: 'EU Blue Card',
    category: VisaCategory.SKILLED_WORKER,
  },
  {
    url: 'https://www.internationalstudent.com/study_usa/way-of-life/working-in-the-usa/',
    country: 'US',
    visaSubclass: 'F-1 Optional Practical Training (OPT)',
    category: VisaCategory.GRADUATE_WORK,
    officialUrl:
      'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-opt-for-f-1-students',
  },
  // The Korea Visa Portal and HiKorea render their guides client-side, so this
  // reads the same Ministry of Justice rules off the Korean embassy in Singapore.
  {
    url: 'https://overseas.mofa.go.kr/sg-en/brd/m_2444/view.do?seq=761423',
    country: 'KR',
    visaSubclass: 'D-10-1 Job Seeker',
    category: VisaCategory.JOB_SEEKER,
    officialUrl: 'https://www.visa.go.kr/',
    stepsAreLocal: true,
  },
]
