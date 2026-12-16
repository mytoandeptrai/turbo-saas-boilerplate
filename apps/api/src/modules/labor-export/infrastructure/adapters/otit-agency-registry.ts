import { Injectable } from '@nestjs/common'
import { load } from 'cheerio'
import { getDocumentProxy } from 'unpdf'

import { fetchSource } from '@/modules/labor-export/infrastructure/adapters/labor-http'
import { parseOtitPage } from '@/modules/labor-export/infrastructure/adapters/otit-registry.parser'

import type { AgencyRegistryReader } from '@/modules/labor-export/application/ports/agency-registry.port'
import type { AgencyRegistrySource } from '@/modules/labor-export/application/ports/labor-source-catalog'
import type { LaborAgencyEntry } from '@/modules/labor-export/domain/models/labor-agency'
import type { PdfTextItem } from '@/modules/labor-export/infrastructure/adapters/otit-registry.parser'

/** Reads the PDF lists of sending organisations that OTIT links from its index page. */
@Injectable()
export class OtitAgencyRegistry implements AgencyRegistryReader {
  async read(source: AgencyRegistrySource): Promise<LaborAgencyEntry[]> {
    const fileUrl = await this.#findFile(source)
    const file = await (await fetchSource(fileUrl)).arrayBuffer()
    const pdf = await getDocumentProxy(new Uint8Array(file))

    const entries = new Map<string, LaborAgencyEntry>()
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number)
      const content = await page.getTextContent()
      const items: PdfTextItem[] = []
      for (const item of content.items) {
        if ('str' in item) {
          items.push({
            x: item.transform[4] as number,
            y: item.transform[5] as number,
            text: item.str,
          })
        }
      }
      for (const entry of parseOtitPage(items, source)) entries.set(entry.registryNumber, entry)
    }
    return [...entries.values()]
  }

  async #findFile(source: AgencyRegistrySource): Promise<string> {
    const $ = load(await (await fetchSource(source.indexUrl)).text())
    for (const anchor of $('a[href]').toArray()) {
      const url = new URL($(anchor).attr('href')!, source.indexUrl).toString()
      if (source.filePattern.test(url)) return url
    }
    throw new Error(`No file matching ${source.filePattern} on ${source.indexUrl}`)
  }
}
