import { describe, expect, it } from 'vitest'

import { parseSitemap } from '@/modules/scholarship/infrastructure/crawler/source-catalog'

describe('parseSitemap', () => {
  it('returns post URLs ordered by most recent modification', () => {
    const xml = `<urlset>
      <url><loc>https://s.example/old/</loc><lastmod>2013-07-01T11:20:46+00:00</lastmod></url>
      <url>
        <loc>https://s.example/new/</loc>
        <lastmod>2026-02-28T09:00:00+00:00</lastmod>
      </url>
      <url><loc>https://s.example/undated/</loc></url>
    </urlset>`

    expect(parseSitemap(xml)).toEqual([
      'https://s.example/new/',
      'https://s.example/old/',
      'https://s.example/undated/',
    ])
  })

  it('returns nothing for a document without url entries', () => {
    expect(parseSitemap('<sitemapindex></sitemapindex>')).toEqual([])
  })
})
