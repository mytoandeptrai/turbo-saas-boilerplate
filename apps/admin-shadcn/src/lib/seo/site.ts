import { env } from '@/config/env'

import type { Metadata } from 'next'

export const SITE_NAME = env.NEXT_PUBLIC_APP_NAME
export const CONTACT_EMAIL = 'mytoandn@gmail.com'
export const SITE_URL = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')
export const SITE_DESCRIPTION =
  'Tra cứu học bổng du học, so sánh chi phí thực sau học bổng và xem hướng dẫn từng bước xin visa làm việc, working holiday tại Úc, New Zealand, Đức. Dữ liệu lấy từ nguồn chính thức.'

/** Square site logo, referenced by structured data. */
export const LOGO_PATH = '/logo.png'

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

/** Search engines show about 160 characters of a description. */
export function truncate(text: string, max = 160): string {
  const clean = text.replaceAll(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  return `${clean.slice(0, clean.lastIndexOf(' ', max - 1))}…`
}

/** Lowercase ASCII slug; Vietnamese accents and "đ" are folded. */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replaceAll(/[\u0300-\u036F]/g, '')
    .replaceAll(/[đĐ]/g, 'd')
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')
}

/** The site-wide share card; a route's own `opengraph-image` file takes precedence. */
const DEFAULT_OG_IMAGE = '/opengraph-image'

interface PageMetadataInput {
  title: string
  description: string
  path: string
  /** Set for pages that should stay out of search results */
  noIndex?: boolean
  /** Set when the route has its own `opengraph-image` file, which an explicit image would hide */
  hasOwnImage?: boolean
}

/** Title, description, canonical URL and social cards for one page. */
export function pageMetadata({
  title,
  description,
  path,
  noIndex,
  hasOwnImage,
}: PageMetadataInput): Metadata {
  const summary = truncate(description)
  const images = hasOwnImage ? undefined : [DEFAULT_OG_IMAGE]
  return {
    title,
    description: summary,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'vi_VN',
      siteName: SITE_NAME,
      title,
      description: summary,
      url: path,
      ...(images && { images }),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: summary,
      ...(images && { images }),
    },
    ...(noIndex && { robots: { index: false, follow: false } }),
  }
}

export const NO_INDEX: Metadata = { robots: { index: false, follow: false } }
