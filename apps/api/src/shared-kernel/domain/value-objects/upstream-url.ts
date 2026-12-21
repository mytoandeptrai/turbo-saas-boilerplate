import { BlockList, isIP } from 'node:net'

/** `<NAME>` in an upstream URL is replaced by the value the caller puts in the path */
export const PLACEHOLDER_PATTERN = /<[A-Za-z][A-Za-z0-9_]*>/g

const PROBE = 'placeholder'
const INTERNAL_SUFFIXES = ['.localhost', '.local', '.internal', '.lan', '.home.arpa']

const internal = new BlockList()
for (const [address, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 3],
] as const) {
  internal.addSubnet(address, prefix, 'ipv4')
}
for (const [address, prefix] of [
  ['::', 127],
  ['64:ff9b::', 96],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
] as const) {
  internal.addSubnet(address, prefix, 'ipv6')
}

/** Loopback, private, link-local and other non-public addresses */
export function isInternalAddress(address: string): boolean {
  const version = isIP(address)
  if (version === 4) return internal.check(address, 'ipv4')
  if (version !== 6) return false
  // An IPv4 address wrapped in IPv6 is judged as IPv4
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address)
  if (mapped?.[1]) return internal.check(mapped[1], 'ipv4')
  return address.toLowerCase().startsWith('::ffff:') || internal.check(address, 'ipv6')
}

export function placeholdersOf(url: string): string[] {
  return url.match(PLACEHOLDER_PATTERN) ?? []
}

/**
 * Why an upstream URL cannot be stored, or null when it is acceptable:
 * HTTPS only, no credentials, never localhost or an internal address.
 */
export function upstreamUrlIssue(raw: string): string | null {
  let url: URL
  try {
    url = new URL(raw.replaceAll(PLACEHOLDER_PATTERN, PROBE))
  } catch {
    return 'upstream_url is not a valid URL'
  }
  if (url.protocol !== 'https:') return 'upstream_url must use https'
  if (url.username || url.password) return 'upstream_url must not contain credentials'

  const host = url.hostname.toLowerCase().replace(/\.$/, '')
  // A placeholder may fill a path or query value, never choose the host
  if (host.includes(PROBE)) return 'upstream_url must not use a placeholder in the host'
  const address = host.startsWith('[') ? host.slice(1, -1) : host
  if (
    host === 'localhost' ||
    INTERNAL_SUFFIXES.some((suffix) => host.endsWith(suffix)) ||
    isInternalAddress(address) ||
    // A bare number such as "2130706433" is still an IPv4 address to the resolver
    /^\d+$/.test(host) ||
    /^0x[0-9a-f]+$/.test(host)
  ) {
    return 'upstream_url must not point to localhost or an internal address'
  }
  return null
}

/** Fills the single placeholder of a dynamic product with the caller's value */
export function resolveUpstreamUrl(url: string, value: string | undefined): string {
  return value === undefined ? url : url.replaceAll(PLACEHOLDER_PATTERN, encodeURIComponent(value))
}
