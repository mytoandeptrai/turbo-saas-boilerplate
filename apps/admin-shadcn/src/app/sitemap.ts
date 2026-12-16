import { appPaths } from '@/config/app-paths'
import { SCHOLARSHIP_COUNTRIES, VISA_COUNTRIES } from '@/lib/seo/countries'
import {
  getAllLaborJobOrders,
  getAllPrograms,
  getAllScholarships,
  getLaborPrograms,
  getVisaPathways,
} from '@/lib/seo/portal-data'
import { absoluteUrl } from '@/lib/seo/site'

import type { MetadataRoute } from 'next'

/**
 * Rebuilt every five minutes so new scholarships appear without a redeploy.
 * Next.js needs a literal here; keep it equal to REVALIDATE_SECONDS.
 */
export const revalidate = 300

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [scholarships, programs, pathways, laborPrograms, jobOrders] = await Promise.all([
    getAllScholarships(),
    getAllPrograms(),
    getVisaPathways(),
    getLaborPrograms(),
    getAllLaborJobOrders(),
  ])
  const scholarshipCountries = new Set(scholarships?.map((item) => item.countryCode))
  const visaCountries = new Set(pathways?.data.map((item) => item.country))

  return [
    { url: absoluteUrl(appPaths.home.href), changeFrequency: 'daily', priority: 1 },
    { url: absoluteUrl(appPaths.scholarships.href), changeFrequency: 'daily', priority: 0.9 },
    { url: absoluteUrl(appPaths.visaPathways.href), changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluteUrl(appPaths.laborExport.href), changeFrequency: 'daily', priority: 0.9 },
    {
      url: absoluteUrl(appPaths.laborExport.jobOrders.href),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: absoluteUrl(appPaths.laborExport.agencies.href),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    { url: absoluteUrl(appPaths.about.href), changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluteUrl(appPaths.contact.href), changeFrequency: 'yearly', priority: 0.4 },
    { url: absoluteUrl(appPaths.privacy.href), changeFrequency: 'yearly', priority: 0.3 },
    { url: absoluteUrl(appPaths.terms.href), changeFrequency: 'yearly', priority: 0.3 },
    // Only countries that have content: an empty landing page is not worth indexing
    ...SCHOLARSHIP_COUNTRIES.filter((country) => scholarshipCountries.has(country.code)).map(
      (country) => ({
        url: absoluteUrl(appPaths.scholarships.country.getHref(country.slug)),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }),
    ),
    ...VISA_COUNTRIES.filter((country) => visaCountries.has(country.code)).map((country) => ({
      url: absoluteUrl(appPaths.visaPathways.country.getHref(country.slug)),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...(pathways?.data ?? []).map((pathway) => ({
      url: absoluteUrl(appPaths.visaPathways.detail.getHref(pathway.slug)),
      lastModified: new Date(pathway.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...(laborPrograms?.data ?? []).map((program) => ({
      url: absoluteUrl(appPaths.laborExport.programs.getHref(program.slug)),
      lastModified: program.lastCrawledAt ? new Date(program.lastCrawledAt) : undefined,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // Open orders only: the API leaves expired ones out
    ...(jobOrders ?? []).map((order) => ({
      url: absoluteUrl(appPaths.laborExport.jobOrders.getHref(order.id)),
      lastModified: new Date(order.lastCrawledAt),
      changeFrequency: 'daily' as const,
      priority: 0.5,
    })),
    ...(scholarships ?? []).map((scholarship) => ({
      url: absoluteUrl(appPaths.scholarships.detail.getHref(scholarship.slug)),
      lastModified: new Date(scholarship.lastCrawledAt),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...(programs ?? []).map((program) => ({
      url: absoluteUrl(appPaths.programs.detail.getHref(program.id)),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ]
}
