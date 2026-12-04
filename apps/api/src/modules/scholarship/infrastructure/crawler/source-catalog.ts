import { Injectable } from '@nestjs/common'

import { SourceKind } from '@/modules/scholarship/application/ports/source-catalog.port'
import { fetchText } from '@/modules/scholarship/infrastructure/crawler/http-page-fetcher'

import type { SourceCatalog } from '@/modules/scholarship/application/ports/source-catalog.port'

/** Official pages of the priority government and EU scholarships. */
export const SEED_URLS = [
  // Taiwan MOE / MOFA Taiwan Scholarship
  'https://english.moe.gov.tw/cp-24-16833-23C09-1.html',
  'https://www.scholars4dev.com/taiwan-government-scholarships-for-international-students/',
  // Hungary: Stipendium Hungaricum
  'https://stipendiumhungaricum.hu/apply/',
  // Korea: Global Korea Scholarship (GKS)
  'https://www.studyinkorea.go.kr/en/plan/scholarship.do?tab=gks-tab1',
  // Germany: DAAD
  'https://www.daad.de/en/studying-in-germany/scholarships/daad-scholarships/',
  // EU: Erasmus Mundus Joint Masters
  'https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters',
  // Sweden: Swedish Institute Scholarships for Global Professionals
  'https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/',
  // UK: Chevening (Vietnam page) and Gates Cambridge
  'https://www.chevening.org/scholarship/vietnam/',
  'https://www.gatescambridge.org/apply/',
  // US: Fulbright Vietnamese Student Program
  'https://foreign.fulbrightonline.org/about/foreign-student-program',
  // Japan: MEXT and the ADB-Japan Scholarship Program
  'https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/',
  'https://www.adb.org/work-with-us/careers/japan-scholarship-program',
  // Australia: Australia Awards Vietnam
  'https://www.australiaawardsvietnam.org/index.php/en/scholarships/australia-awards-scholarships',
  // New Zealand: Manaaki scholarships (the official site renders client-side only)
  'https://www.scholars4dev.com/3587/new-zealand-development-scholarships/',
  // France: Eiffel Excellence Scholarship
  'https://www.campusfrance.org/en/eiffel-scholarship-program-of-excellence',
  // Netherlands: NL Scholarship
  'https://www.studyinnl.org/finances/nl-scholarship',
  // Canada: Study in Canada Scholarships
  'https://www.educanada.ca/scholarships-bourses/can/institutions/study-in-canada-sep-etudes-au-canada-pct.aspx?lang=eng',
  // China: Schwarzman Scholars
  'https://www.schwarzmanscholars.org/admissions/',
  // World Bank scholarship programs
  'https://www.worldbank.org/en/programs/scholarships',
] as const

export const SCHOLARS4DEV_SITEMAP_URL = 'https://www.scholars4dev.com/post-sitemap.xml'

/** Post sitemaps of general opportunity sites; only their scholarship posts are taken. */
export const AGGREGATOR_SITEMAP_URLS = [
  'https://scholarshipscorner.website/post-sitemap2.xml',
  'https://scholarshipscorner.website/post-sitemap.xml',
  'https://opportunitiescorners.com/post-sitemap.xml',
] as const

interface SitemapEntry {
  loc: string
  lastmod: number
}

function newestFirst(entries: SitemapEntry[]): string[] {
  return entries.toSorted((a, b) => b.lastmod - a.lastmod).map((entry) => entry.loc)
}

function parseSitemapEntries(xml: string): SitemapEntry[] {
  const entries: SitemapEntry[] = []
  for (const [, block = ''] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>\s*([^<\s]+)\s*<\/loc>/.exec(block)?.[1]
    if (!loc) continue
    const lastmod = Date.parse(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/.exec(block)?.[1] ?? '')
    entries.push({ loc, lastmod: Number.isNaN(lastmod) ? 0 : lastmod })
  }
  return entries
}

/** Post URLs of a sitemap, most recently modified first. */
export function parseSitemap(xml: string): string[] {
  return newestFirst(parseSitemapEntries(xml))
}

/** Scholarship post URLs across several sitemaps, most recently modified first. */
export function mergeScholarshipPosts(sitemaps: string[]): string[] {
  const seen = new Set<string>()
  const entries = sitemaps
    .flatMap((xml) => parseSitemapEntries(xml))
    .filter(({ loc }) => /scholarship/i.test(new URL(loc).pathname))
    .filter(({ loc }) => !seen.has(loc) && seen.add(loc))
  return newestFirst(entries)
}

@Injectable()
export class HttpSourceCatalog implements SourceCatalog {
  async listUrls(source: SourceKind, limit: number): Promise<string[]> {
    if (source === SourceKind.SEEDS) return SEED_URLS.slice(0, limit)
    if (source === SourceKind.AGGREGATORS) return (await this.#aggregatorPosts()).slice(0, limit)
    return parseSitemap(await fetchText(SCHOLARS4DEV_SITEMAP_URL)).slice(0, limit)
  }

  /** One unreachable aggregator must not hide the others. */
  async #aggregatorPosts(): Promise<string[]> {
    const results = await Promise.allSettled(AGGREGATOR_SITEMAP_URLS.map((url) => fetchText(url)))
    const sitemaps = results.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value] : [],
    )
    if (sitemaps.length === 0) throw new Error('No aggregator sitemap could be fetched')
    return mergeScholarshipPosts(sitemaps)
  }
}
