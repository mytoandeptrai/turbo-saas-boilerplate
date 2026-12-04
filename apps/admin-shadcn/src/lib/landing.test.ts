import { describe, expect, it } from 'vitest'

import { landingPath } from '@/lib/landing'

describe('landingPath', () => {
  it('sends admins to the dashboard', () => {
    expect(landingPath('ADMIN')).toBe('/dashboards/analytics')
  })

  it('sends other accounts to the public portal, not an admin page', () => {
    expect(landingPath('USER')).toBe('/scholarships')
    expect(landingPath(null)).toBe('/scholarships')
    expect(landingPath(undefined)).toBe('/scholarships')
  })

  it('returns to the page the visitor was heading to', () => {
    expect(landingPath('ADMIN', '/crawlers')).toBe('/crawlers')
    expect(landingPath('USER', '/settings/general')).toBe('/settings/general')
  })

  it.each(['https://evil.example', '//evil.example', String.raw`/\evil.example`, 'crawlers', ''])(
    'ignores the non-local target %j',
    (target) => {
      expect(landingPath('ADMIN', target)).toBe('/dashboards/analytics')
    },
  )
})
