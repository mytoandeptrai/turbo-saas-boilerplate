import { describe, expect, it } from 'vitest'

import { JOB_ORDER_SOURCES } from '@/modules/labor-export/application/ports/labor-source-catalog'
import {
  parseHtmlListing,
  parseSitemapListing,
} from '@/modules/labor-export/infrastructure/adapters/job-order-listing.parser'

const source = (name: string) => JOB_ORDER_SOURCES.find((candidate) => candidate.name === name)!

describe('parseHtmlListing', () => {
  it('keeps only recruitment notices of a listing that mixes in other news', () => {
    const html = `
      <a href="/tin-tuc/6788/Tiep-nhan-ho-so.aspx">Tiếp nhận hồ sơ đi làm việc tại Khách sạn Đông Cảng</a>
      <a href="/tin-tuc/6790/Lich-thi.aspx">Thông báo lịch thi tiếng Hàn</a>
      <a href="/tin-tuc/6788/Tiep-nhan-ho-so.aspx">Tiếp nhận hồ sơ đi làm việc tại Khách sạn Đông Cảng</a>
      <a href="https://example.com/tin-tuc/1/x.aspx">Tiếp nhận hồ sơ đi làm việc</a>`
    expect(parseHtmlListing(html, source('Trung tâm Lao động ngoài nước (COLAB)'))).toEqual([
      'https://colab.moha.gov.vn/tin-tuc/6788/Tiep-nhan-ho-so.aspx',
    ])
  })

  it('takes order pages and skips categories', () => {
    const html = `
      <a href="https://topdonhang.com/don-hang-thuc-pham-osaka-4/">Thực phẩm Osaka</a>
      <a href="https://topdonhang.com/don-hang/">Đơn hàng</a>
      <a href="https://topdonhang.com/don-hang/page/2/">2</a>`
    expect(parseHtmlListing(html, source('topdonhang.com'))).toEqual([
      'https://topdonhang.com/don-hang-thuc-pham-osaka-4/',
    ])
  })
})

describe('parseSitemapListing', () => {
  it('returns order pages, most recently modified first', () => {
    const xml = `<urlset>
      <url><loc>https://vieclamdailoan.com/don-hang-dai-loan/don-hang-a</loc><lastmod>2026-12-01</lastmod></url>
      <url><loc>https://vieclamdailoan.com/don-hang-dai-loan</loc><lastmod>2026-12-16</lastmod></url>
      <url><loc>https://vieclamdailoan.com/don-hang-dai-loan/don-hang-b</loc><lastmod>2026-12-10</lastmod></url>
    </urlset>`
    expect(parseSitemapListing(xml, source('vieclamdailoan.com'))).toEqual([
      'https://vieclamdailoan.com/don-hang-dai-loan/don-hang-b',
      'https://vieclamdailoan.com/don-hang-dai-loan/don-hang-a',
    ])
  })
})
