import { describe, expect, it } from 'vitest'

import {
  mergeScholarshipPosts,
  parseSitemap,
} from '@/modules/scholarship/infrastructure/crawler/source-catalog'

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

const url = (loc: string, lastmod: string) =>
  `<url><loc>${loc}</loc><lastmod>${lastmod}</lastmod></url>`

describe('mergeScholarshipPosts', () => {
  it('keeps scholarship posts only, newest first across sitemaps, without duplicates', () => {
    const first = `<urlset>
      ${url('https://a.example/daad-scholarship/', '2026-01-01T00:00:00+00:00')}
      ${url('https://a.example/youth-forum-2026/', '2026-05-01T00:00:00+00:00')}
    </urlset>`
    const second = `<urlset>
      ${url('https://b.example/Erasmus-Scholarship-2027/', '2026-03-01T00:00:00+00:00')}
      ${url('https://a.example/daad-scholarship/', '2026-01-01T00:00:00+00:00')}
    </urlset>`

    expect(mergeScholarshipPosts([first, second])).toEqual([
      'https://b.example/Erasmus-Scholarship-2027/',
      'https://a.example/daad-scholarship/',
    ])
  })
})
