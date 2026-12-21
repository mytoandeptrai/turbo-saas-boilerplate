import { describe, expect, it } from 'vitest'

import { parseCsv, toProductDrafts } from '@/modules/marketplace/domain/product-csv'

const row = (overrides: Record<string, string>) => ({
  product_id: 'whale-top',
  product_type: 'api',
  name: 'Top whales',
  price: '0.05',
  source: 'A',
  upstream_url: 'internal://whales',
  ...overrides,
})

describe('toProductDrafts', () => {
  it('maps the PRD sample rows for models A, B and C', () => {
    const { drafts, issues } = toProductDrafts([
      row({ cache_ttl: '3600' }),
      row({
        product_id: 'dn-house',
        source: 'B',
        upstream_url: 's3://dataset/dn.json',
        provider: 'DataCo',
        cost: '1000',
        cache_ttl: '86400',
      }),
      row({
        product_id: 'weather',
        source: 'C',
        upstream_url: 'https://api.wx.example/v1',
        provider: 'WeatherCo',
        provider_share: '0.9',
      }),
    ])

    expect(issues).toEqual([])
    expect(drafts.map((d) => d.source)).toEqual(['A', 'B', 'C'])
    expect(drafts[0]?.cacheTtl).toBe(3600)
    expect(drafts[1]).toMatchObject({ providerName: 'DataCo', cost: '1000' })
    expect(drafts[2]?.shareBps).toBe(9000)
  })

  it('accepts ecommerce and prepaid rows in the same file', () => {
    const { drafts, issues } = toProductDrafts([
      { product_id: 'pan-28', product_type: 'ecommerce', name: 'Pan', price: '19.9', stock: '5' },
      {
        product_id: 'pack-100',
        product_type: 'prepaid_package',
        name: '100 credits',
        price: '0.65',
        credits: '100',
      },
    ])

    expect(issues).toEqual([])
    expect(drafts[0]?.stock).toBe(5)
    expect(drafts[1]?.credits).toBe(100)
  })

  it('reports each invalid row with its line number', () => {
    const { drafts, issues } = toProductDrafts([
      row({ price: 'free' }),
      row({ product_id: 'Bad Slug' }),
      row({ product_id: 'no-upstream', upstream_url: '' }),
      row({ product_id: 'b-no-provider', source: 'B' }),
      row({ product_id: 'ok' }),
      row({ product_id: 'ok' }),
    ])

    expect(drafts.map((d) => d.slug)).toEqual(['ok'])
    expect(issues.map((issue) => issue.row)).toEqual([2, 3, 4, 5, 7])
  })
})

describe('parseCsv', () => {
  it('reads headers, quoted commas, escaped quotes and CRLF', () => {
    const records = parseCsv(
      'product_id,name,price\r\npan-28,"Pan, 28 ""pro""",19.9\r\n\r\nmug,Mug,4\n',
    )
    expect(records).toEqual([
      { product_id: 'pan-28', name: 'Pan, 28 "pro"', price: '19.9' },
      { product_id: 'mug', name: 'Mug', price: '4' },
    ])
  })

  it('returns nothing for an empty file', () => {
    expect(parseCsv('')).toEqual([])
  })
})
