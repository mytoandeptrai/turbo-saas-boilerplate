import { load } from 'cheerio'

import type { JobOrderSource } from '@/modules/labor-export/application/ports/labor-source-catalog'

/** Job-order links of a listing page, in page order, without duplicates. */
export function parseHtmlListing(html: string, source: JobOrderSource): string[] {
  const $ = load(html)
  const urls = new Set<string>()
  $('a[href]').each((_, anchor) => {
    let url: string
    try {
      url = new URL($(anchor).attr('href')!, source.listingUrl).toString()
    } catch {
      return
    }
    if (!source.linkPattern.test(url)) return
    const title = $(anchor).text().replaceAll(/\s+/g, ' ').trim()
    if (source.titlePattern && !source.titlePattern.test(title)) return
    urls.add(url)
  })
  return [...urls]
}

/** Job-order pages of a sitemap, most recently modified first. */
export function parseSitemapListing(xml: string, source: JobOrderSource): string[] {
  const $ = load(xml, { xmlMode: true })
  const entries: { url: string; lastmod: string }[] = []
  $('url').each((_, node) => {
    const url = $(node).find('loc').text().trim()
    if (source.linkPattern.test(url)) {
      entries.push({ url, lastmod: $(node).find('lastmod').text().trim() })
    }
  })
  return entries.toSorted((a, b) => b.lastmod.localeCompare(a.lastmod)).map((entry) => entry.url)
}
