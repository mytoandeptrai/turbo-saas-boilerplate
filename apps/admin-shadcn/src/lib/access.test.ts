import { describe, expect, it } from 'vitest'

import { canOpen, isPublicPath } from '@/lib/access'

describe('isPublicPath', () => {
  it.each([
    '/',
    '/scholarships',
    '/scholarships/taiwan-moe-scholarship',
    '/programs/3f0c',
    '/visa-pathways',
    '/visa-pathways/3f0c',
    '/xuat-khau-lao-dong',
    '/xuat-khau-lao-dong/don-hang/3f0c',
    '/xuat-khau-lao-dong/tra-cuu-cong-ty',
    '/gioi-thieu',
    '/lien-he',
    '/chinh-sach-bao-mat',
    '/dieu-khoan-su-dung',
    '/robots.txt',
    '/sitemap.xml',
    '/opengraph-image',
    '/manifest.webmanifest',
    '/icon.svg',
    '/apple-icon.png',
    '/logo.png',
    '/icon-192.png',
    '/icon-maskable-512.png',
    '/opengraph-image-16t1j6',
  ])('lets visitors open %s', (pathname) => {
    expect(isPublicPath(pathname)).toBe(true)
  })

  it.each([
    '/crawlers',
    '/users',
    '/roles',
    '/audit-logs',
    '/login-logs',
    '/settings/general',
    '/scholarships-admin',
    '/programsx',
    '/sitemap.xml/users',
  ])('requires a session for %s', (pathname) => {
    expect(isPublicPath(pathname)).toBe(false)
  })
})

describe('canOpen', () => {
  it('lets admins open every page', () => {
    expect(canOpen('ADMIN', '/crawlers')).toBe(true)
    expect(canOpen('ADMIN', '/settings/general')).toBe(true)
  })

  it('keeps other accounts out of the admin console', () => {
    expect(canOpen('USER', '/crawlers')).toBe(false)
    expect(canOpen('USER', '/audit-logs')).toBe(false)
    expect(canOpen(null, '/users')).toBe(false)
  })

  it('lets other accounts open the portal and their settings', () => {
    expect(canOpen('USER', '/scholarships/taiwan')).toBe(true)
    expect(canOpen('USER', '/settings/general')).toBe(true)
  })
})
