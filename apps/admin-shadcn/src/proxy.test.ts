import { describe, expect, it } from 'vitest'

import { isPublicPath } from '@/proxy'

describe('isPublicPath', () => {
  it.each([
    '/',
    '/scholarships',
    '/scholarships/taiwan-moe-scholarship',
    '/programs/3f0c',
    '/visa-pathways',
    '/visa-pathways/3f0c',
  ])('lets visitors open %s', (pathname) => {
    expect(isPublicPath(pathname)).toBe(true)
  })

  it.each([
    '/crawlers',
    '/dashboards/analytics',
    '/users',
    '/roles',
    '/audit-logs',
    '/login-logs',
    '/articles',
    '/settings/general',
    '/scholarships-admin',
    '/programsx',
  ])('requires a session for %s', (pathname) => {
    expect(isPublicPath(pathname)).toBe(false)
  })
})
