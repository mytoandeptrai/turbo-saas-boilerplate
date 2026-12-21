import { placeholdersOf, upstreamUrlIssue } from '@/shared-kernel/domain/value-objects/upstream-url'
import { isUsdcAmount, parseUsdc } from '@/shared-kernel/domain/value-objects/usdc'

/** Columns of the Phase 1 product CSV, in the order of the sample file */
export const SHEET_COLUMNS = [
  'product_id',
  'name',
  'description',
  'category',
  'tags',
  'product_type',
  'http_method',
  'price',
  'pay_to',
  'upstream_url',
  'upstream_auth_header',
  'upstream_auth_value',
  'dynamic',
  'dynamic_examples',
  'cache_ttl_seconds',
  'active',
] as const

type SheetColumn = (typeof SHEET_COLUMNS)[number]

/** Phase 1 does not sell credits: a row filling one of these columns is rejected */
const CREDIT_COLUMNS = ['payment_mode', 'credits']
const MAX_CACHE_TTL_SECONDS = 86_400

const REQUIRED_COLUMNS: SheetColumn[] = [
  'product_id',
  'name',
  'product_type',
  'http_method',
  'price',
  'pay_to',
  'upstream_url',
]

/** A validated row: a fixed-price JSON API sold per call */
export interface SheetProduct {
  row: number
  slug: string
  name: string
  description: string
  category: string | null
  tags: string[]
  /** Base units */
  price: bigint
  payTo: string
  upstreamUrl: string
  /** The credential is still plain text here; it is encrypted before it is stored */
  auth: { header: string; value: string } | null
  dynamic: boolean
  dynamicExamples: string[]
  /** How long the gateway answers from its cache; 0 calls the upstream every time */
  cacheTtlSeconds: number
  active: boolean
}

export interface SheetIssue {
  row: number
  message: string
}

export interface SheetResult {
  products: SheetProduct[]
  issues: SheetIssue[]
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const MAX_SLUG_LENGTH = 64
const HEADER_NAME_PATTERN = /^[A-Za-z0-9!#$%&'*+.^_`|~-]+$/
const YES = new Set(['yes', 'true', '1', 'y'])
const NO = new Set(['no', 'false', '0', 'n'])

const list = (value: string) =>
  value
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean)

function flag(value: string, fallback: boolean): boolean | null {
  const normalized = value.toLowerCase()
  if (normalized === '') return fallback
  if (YES.has(normalized)) return true
  if (NO.has(normalized)) return false
  return null
}

/** Columns the header must have but does not */
export function missingColumns(header: string[]): string[] {
  const present = new Set(header.map((column) => column.trim().toLowerCase()))
  return REQUIRED_COLUMNS.filter((column) => !present.has(column))
}

/**
 * Validates CSV records (header → value) against the wallets of the connected business.
 * A row with any problem is rejected as a whole and reported with its line number.
 */
export function toSheetProducts(
  records: (Record<string, string> | null)[],
  wallets: string[],
  /** Line of each record in the file; without it records are taken as one per line */
  lines?: number[],
): SheetResult {
  const products: SheetProduct[] = []
  const issues: SheetIssue[] = []
  const seen = new Set<string>()
  const payable = new Map(wallets.map((wallet) => [wallet.toLowerCase(), wallet]))

  for (const [index, raw] of records.entries()) {
    const row = lines?.[index] ?? index + 2 // 1-based, after the header line
    const reject = (message: string) => issues.push({ row, message })
    if (!raw) {
      reject('the row does not have the same number of cells as the header')
      continue
    }
    const get = (column: SheetColumn) => (raw[column] ?? '').trim()

    if (CREDIT_COLUMNS.some((column) => (raw[column] ?? '').trim() !== '')) {
      reject('credit is not supported yet: remove payment_mode and credits')
      continue
    }

    const slug = get('product_id')
    if (!SLUG_PATTERN.test(slug) || slug.length > MAX_SLUG_LENGTH) {
      reject(`product_id "${slug}" must be lowercase letters, digits and hyphens`)
      continue
    }
    if (seen.has(slug)) {
      reject(`product_id "${slug}" is duplicated in the file`)
      continue
    }
    if (!get('name')) {
      reject('name is required')
      continue
    }
    if (get('product_type') !== 'api') {
      reject(`product_type "${get('product_type')}" is not supported: only "api"`)
      continue
    }
    if (get('http_method').toUpperCase() !== 'GET') {
      reject(`http_method "${get('http_method')}" is not supported: only "GET"`)
      continue
    }
    const price = get('price')
    if (!isUsdcAmount(price) || parseUsdc(price) <= 0n) {
      reject(`price "${price}" must be a positive USDC amount with at most 6 decimals`)
      continue
    }
    const payTo = payable.get(get('pay_to').toLowerCase())
    if (!payTo) {
      reject(`pay_to "${get('pay_to')}" is not a wallet of the connected business`)
      continue
    }

    const upstreamUrl = get('upstream_url')
    const urlIssue = upstreamUrl ? upstreamUrlIssue(upstreamUrl) : 'upstream_url is required'
    if (urlIssue) {
      reject(urlIssue)
      continue
    }

    const header = get('upstream_auth_header')
    const value = get('upstream_auth_value')
    if ((header === '') !== (value === '')) {
      reject('upstream_auth_header and upstream_auth_value must be given together')
      continue
    }
    if (header && !HEADER_NAME_PATTERN.test(header)) {
      reject(`upstream_auth_header "${header}" is not a valid header name`)
      continue
    }

    const dynamic = flag(get('dynamic'), false)
    if (dynamic === null) {
      reject(`dynamic "${get('dynamic')}" must be yes or no`)
      continue
    }
    const placeholders = placeholdersOf(upstreamUrl)
    if (dynamic && placeholders.length !== 1) {
      reject('dynamic=yes requires exactly one <NAME> placeholder in upstream_url')
      continue
    }
    if (!dynamic && placeholders.length > 0) {
      reject(`upstream_url has the placeholder ${placeholders[0]} but dynamic is not yes`)
      continue
    }
    const ttl = get('cache_ttl_seconds') || '0'
    if (!/^\d+$/.test(ttl) || Number(ttl) > MAX_CACHE_TTL_SECONDS) {
      reject(`cache_ttl_seconds "${ttl}" must be a whole number from 0 to ${MAX_CACHE_TTL_SECONDS}`)
      continue
    }
    const active = flag(get('active'), true)
    if (active === null) {
      reject(`active "${get('active')}" must be yes or no`)
      continue
    }

    seen.add(slug)
    products.push({
      row,
      slug,
      name: get('name'),
      description: get('description'),
      category: get('category') || null,
      // The brief separates tags with "|"; ";" is still read
      tags: list(get('tags').replaceAll('|', ';')),
      price: parseUsdc(price),
      payTo,
      upstreamUrl,
      auth: header ? { header, value } : null,
      dynamic,
      dynamicExamples: dynamic ? list(get('dynamic_examples')) : [],
      cacheTtlSeconds: Number(ttl),
      active,
    })
  }

  return { products, issues }
}
