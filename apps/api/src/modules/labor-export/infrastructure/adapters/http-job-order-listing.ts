import { Injectable } from '@nestjs/common'

import {
  parseHtmlListing,
  parseSitemapListing,
} from '@/modules/labor-export/infrastructure/adapters/job-order-listing.parser'
import { fetchSource } from '@/modules/labor-export/infrastructure/adapters/labor-http'

import type { JobOrderListing } from '@/modules/labor-export/application/ports/job-order-listing.port'
import type { JobOrderSource } from '@/modules/labor-export/application/ports/labor-source-catalog'

@Injectable()
export class HttpJobOrderListing implements JobOrderListing {
  async list(source: JobOrderSource, limit: number): Promise<string[]> {
    const body = await (await fetchSource(source.listingUrl)).text()
    const urls =
      source.listingKind === 'sitemap'
        ? parseSitemapListing(body, source)
        : parseHtmlListing(body, source)
    return urls.slice(0, limit)
  }
}
