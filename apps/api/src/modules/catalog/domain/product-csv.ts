import { isUsdcAmount } from '@/shared-kernel/domain/value-objects/usdc'

export const PRODUCT_TYPES = ['ecommerce', 'api', 'prepaid_package'] as const
export type ProductType = (typeof PRODUCT_TYPES)[number]

export const CSV_COLUMNS = [
  'product_id',
  'product_type',
  'name',
  'price',
  'source',
  'upstream_url',
  'provider',
  'provider_share',
  'cost',
  'cache_ttl',
] as const

/** Optional columns beyond the PRD: catalogue metadata for the storefront. */
const OPTIONAL_COLUMNS = ['description', 'category', 'stock', 'credits'] as const

export interface ProductDraft {
  slug: string
  productType: ProductType
  name: string
  /** Decimal USDC string */
  price: string
  description?: string
  category?: string
  stock?: number
  credits?: number
  source?: 'A' | 'B' | 'C'
  upstreamUrl?: string
  providerName?: string
  /** Provider share in basis points */
  shareBps?: number
  /** Decimal USDC string, per call: production cost (A) or allocated acquisition cost (B) */
  cost?: string
  cacheTtl?: number
  imageUrl?: string
  sample?: unknown
}

export interface CsvIssue {
  row: number
  message: string
}

export interface CsvResult {
  drafts: ProductDraft[]
  issues: CsvIssue[]
}

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,62}$/

/** Convert raw CSV records (header → value) into validated product drafts. */
export function toProductDrafts(records: Record<string, string>[]): CsvResult {
  const drafts: ProductDraft[] = []
  const issues: CsvIssue[] = []
  const seen = new Set<string>()

  for (const [index, raw] of records.entries()) {
    const row = index + 2 // 1-based, after the header line
    const get = (column: (typeof CSV_COLUMNS)[number] | (typeof OPTIONAL_COLUMNS)[number]) =>
      (raw[column] ?? '').trim()
    const fail = (message: string) => issues.push({ row, message })

    const slug = get('product_id')
    const productType = get('product_type') as ProductType
    const price = get('price')
    const source = get('source').toUpperCase()

    if (!SLUG_PATTERN.test(slug)) {
      fail(`product_id "${slug}" must be lowercase letters, digits or dashes`)
      continue
    }
    if (seen.has(slug)) {
      fail(`product_id "${slug}" is duplicated`)
      continue
    }
    if (!PRODUCT_TYPES.includes(productType)) {
      fail(`product_type "${productType}" is not one of ${PRODUCT_TYPES.join(', ')}`)
      continue
    }
    if (!get('name')) {
      fail('name is required')
      continue
    }
    if (!isUsdcAmount(price)) {
      fail(`price "${price}" is not a valid USDC amount`)
      continue
    }

    const draft: ProductDraft = { slug, productType, name: get('name'), price }
    if (get('description')) draft.description = get('description')
    if (get('category')) draft.category = get('category')

    const intColumn = (column: 'stock' | 'credits' | 'cache_ttl'): number | undefined | null => {
      const value = get(column)
      if (!value) return undefined
      const parsed = Number(value)
      if (!Number.isInteger(parsed) || parsed < 0) {
        fail(`${column} "${value}" must be a non-negative integer`)
        return null
      }
      return parsed
    }

    const stock = intColumn('stock')
    const credits = intColumn('credits')
    const cacheTtl = intColumn('cache_ttl')
    if (stock === null || credits === null || cacheTtl === null) continue
    if (stock !== undefined) draft.stock = stock
    if (credits !== undefined) draft.credits = credits

    if (productType === 'prepaid_package' && !draft.credits) {
      fail('prepaid_package requires a positive credits value')
      continue
    }

    if (productType === 'api') {
      if (source !== 'A' && source !== 'B' && source !== 'C') {
        fail('api products require source A, B or C')
        continue
      }
      if (!get('upstream_url')) {
        fail('api products require upstream_url')
        continue
      }
      draft.source = source
      draft.upstreamUrl = get('upstream_url')
      if (cacheTtl !== undefined) draft.cacheTtl = cacheTtl
      if (get('provider')) draft.providerName = get('provider')

      const share = get('provider_share')
      if (share) {
        const fraction = Number(share)
        if (Number.isNaN(fraction) || fraction < 0 || fraction > 1) {
          fail(`provider_share "${share}" must be between 0 and 1`)
          continue
        }
        draft.shareBps = Math.round(fraction * 10_000)
      }

      const cost = get('cost')
      if (cost) {
        if (!isUsdcAmount(cost)) {
          fail(`cost "${cost}" is not a valid USDC amount`)
          continue
        }
        draft.cost = cost
      }
      if (source === 'B' && !draft.providerName) {
        fail('source B requires the provider that sold the dataset')
        continue
      }
    }

    seen.add(slug)
    drafts.push(draft)
  }

  return { drafts, issues }
}

/** Minimal RFC 4180 parser: quoted fields, escaped quotes, CRLF. First line is the header. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false

  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"'
        index++
      } else if (char === '"') {
        quoted = false
      } else {
        field += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[index + 1] === '\n') index++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += char
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  const filled = rows.filter((cells) => cells.some((cell) => cell.trim() !== ''))
  const header = filled[0]
  if (!header) return []
  const lines = filled.slice(1)
  const columns = header.map((column) => column.trim().toLowerCase())
  return lines.map((cells) =>
    Object.fromEntries(columns.map((column, index) => [column, cells[index] ?? ''])),
  )
}
