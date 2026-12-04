import { VisaCategory } from '@/modules/visa-pathways/domain/enums/visa-category.enum'

export interface VisaSource {
  url: string
  /** ISO 3166-1 alpha-2 */
  country: string
  /** Canonical name, so a re-crawl always updates the same record */
  visaSubclass: string
  category: VisaCategory
}

/** Official government pages of the tracked visa pathways. */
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
]
