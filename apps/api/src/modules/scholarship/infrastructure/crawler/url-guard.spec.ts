import { describe, expect, it } from 'vitest'

import {
  assertPublicUrl,
  isNonPublicAddress,
  UnsafeUrlError,
} from '@/modules/scholarship/infrastructure/crawler/url-guard'

describe('url guard', () => {
  it.each([
    '127.0.0.1',
    '10.1.2.3',
    '172.16.0.1',
    '192.168.1.1',
    '169.254.169.254',
    '0.0.0.0',
    '::1',
    'fd00::1',
    'fe80::1',
    '::ffff:127.0.0.1',
  ])('treats %s as non-public', (address) => {
    expect(isNonPublicAddress(address)).toBe(true)
  })

  it.each(['8.8.8.8', '172.32.0.1', '2606:4700:4700::1111'])('treats %s as public', (address) => {
    expect(isNonPublicAddress(address)).toBe(false)
  })

  it('accepts a host that resolves to public addresses only', async () => {
    await expect(
      assertPublicUrl('https://example.org/page', async () => ['93.184.216.34']),
    ).resolves.toBeUndefined()
  })

  it('rejects a host with any non-public address', async () => {
    await expect(
      assertPublicUrl('https://internal.example/', async () => ['93.184.216.34', '10.0.0.5']),
    ).rejects.toBeInstanceOf(UnsafeUrlError)
  })

  it.each([
    'http://127.0.0.1:6379/',
    'http://[::1]/',
    'http://169.254.169.254/latest/meta-data/',
    'file:///etc/passwd',
    'not a url',
  ])('rejects %s without resolving', async (url) => {
    await expect(
      assertPublicUrl(url, async () => {
        throw new Error('resolver must not be called')
      }),
    ).rejects.toBeInstanceOf(UnsafeUrlError)
  })
})
