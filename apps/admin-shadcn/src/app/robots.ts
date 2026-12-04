import { absoluteUrl } from '@/lib/seo/site'

import type { MetadataRoute } from 'next'

/** Account, sign-in and admin console pages stay out of search engines. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/login',
        '/register',
        '/oauth/',
        '/settings/',
        '/crawlers',
        '/users',
        '/roles',
        '/audit-logs',
        '/login-logs',
      ],
    },
    sitemap: absoluteUrl('/sitemap.xml'),
  }
}
