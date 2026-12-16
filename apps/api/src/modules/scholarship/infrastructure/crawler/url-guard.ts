import { lookup } from 'node:dns/promises'
import { BlockList, isIP } from 'node:net'

/** Thrown for URLs the crawler must never contact; not worth retrying. */
export class UnsafeUrlError extends Error {
  constructor(url: string, reason: string) {
    super(`Refusing to fetch ${url}: ${reason}`)
    this.name = 'UnsafeUrlError'
  }
}

const NON_PUBLIC = new BlockList()
for (const [network, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const) {
  NON_PUBLIC.addSubnet(network, prefix, 'ipv4')
}
for (const [network, prefix] of [
  ['::', 127],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
] as const) {
  NON_PUBLIC.addSubnet(network, prefix, 'ipv6')
}

/** Loopback, private, link-local and other addresses that are not on the public internet. */
export function isNonPublicAddress(address: string): boolean {
  const family = isIP(address)
  if (family === 0) return true
  return NON_PUBLIC.check(address, family === 4 ? 'ipv4' : 'ipv6')
}

export type HostResolver = (hostname: string) => Promise<string[]>

const resolveHost: HostResolver = async (hostname) => {
  const records = await lookup(hostname, { all: true })
  return records.map((record) => record.address)
}

/**
 * Rejects URLs that are not plain http(s) or that resolve to a non-public
 * address, so the crawler cannot be pointed at internal services.
 */
export async function assertPublicUrl(url: string, resolve = resolveHost): Promise<void> {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new UnsafeUrlError(url, 'not a valid URL')
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new UnsafeUrlError(url, 'only http and https are allowed')
  }
  const hostname = parsed.hostname.replaceAll(/^\[|\]$/g, '')
  const addresses = isIP(hostname) === 0 ? await resolve(hostname) : [hostname]
  if (addresses.length === 0 || addresses.some((address) => isNonPublicAddress(address))) {
    throw new UnsafeUrlError(url, 'host is not a public address')
  }
}
