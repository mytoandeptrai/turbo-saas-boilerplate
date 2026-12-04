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
] as const

export const SCHOLARS4DEV_SITEMAP_URL = 'https://www.scholars4dev.com/post-sitemap.xml'

/** Post URLs of a sitemap, most recently modified first. */
export function parseSitemap(xml: string): string[] {
  const entries: { loc: string; lastmod: number }[] = []
  for (const [, block = ''] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>\s*([^<\s]+)\s*<\/loc>/.exec(block)?.[1]
    if (!loc) continue
    const lastmod = Date.parse(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/.exec(block)?.[1] ?? '')
    entries.push({ loc, lastmod: Number.isNaN(lastmod) ? 0 : lastmod })
  }
  return entries.toSorted((a, b) => b.lastmod - a.lastmod).map((entry) => entry.loc)
}

@Injectable()
export class HttpSourceCatalog implements SourceCatalog {
  async listUrls(source: SourceKind, limit: number): Promise<string[]> {
    if (source === SourceKind.SEEDS) return SEED_URLS.slice(0, limit)
    return parseSitemap(await fetchText(SCHOLARS4DEV_SITEMAP_URL)).slice(0, limit)
  }
}
