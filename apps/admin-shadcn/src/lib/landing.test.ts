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

  it('does not send an account to an admin page it cannot open', () => {
    expect(landingPath('USER', '/crawlers')).toBe('/scholarships')
    expect(landingPath('USER', '/users?page=2')).toBe('/scholarships')
  })

  it('keeps the query and hash of the requested page', () => {
    expect(landingPath('USER', '/scholarships?view=programs#top')).toBe(
      '/scholarships?view=programs#top',
    )
  })

  it.each([
    'https://evil.example',
    '//evil.example',
    String.raw`/\evil.example`,
    '/\t/evil.example',
    '/\n/evil.example',
    String.raw`/\t\evil.example`.replace(String.raw`\t`, '\t'),
    'crawlers',
    '',
  ])('ignores the non-local target %j', (target) => {
    expect(landingPath('ADMIN', target)).toBe('/dashboards/analytics')
  })
})
