/**
 * Sensitive field redaction configuration
 *
 * Defines field paths that should be redacted in log output.
 * Supports wildcard * for matching nested fields.
 */
export const redactPaths = [
  // Sensitive fields in request headers
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-api-key"]',
  'req.headers["x-auth-token"]',

  // Generic sensitive fields (supports any nesting depth)
  '*.password',
  '*.confirmPassword',
  '*.oldPassword',
  '*.newPassword',
  '*.token',
  '*.accessToken',
  '*.refreshToken',
  '*.secret',
  '*.apiKey',
  '*.privateKey',
  '*.creditCard',
  '*.cardNumber',
  '*.cvv',
  '*.ssn',

  // Sensitive fields in request body
  'req.body.password',
  'req.body.confirmPassword',
  'req.body.token',
  'req.body.secret',

  // Sensitive fields in response body
  'res.body.token',
  'res.body.accessToken',
  'res.body.refreshToken',
]

/**
 * Replacement text for redacted values
 */
export const redactCensor = '[REDACTED]'

/**
 * Query parameters that describe a visitor (the scholarship match profile).
 * They are needed to answer the request but must not be kept in request logs.
 */
const PRIVATE_QUERY_PARAMS = new Set(['gpa', 'gpaScale', 'ielts', 'toefl', 'workExpYears', 'age'])

/** Replace the values of private query parameters in a request URL. */
export function redactUrl(url: string | undefined): string | undefined {
  const queryStart = url?.indexOf('?') ?? -1
  if (!url || queryStart === -1) return url

  const pairs = url
    .slice(queryStart + 1)
    .split('&')
    .map((pair) => {
      const key = pair.split('=', 1)[0] ?? ''
      return PRIVATE_QUERY_PARAMS.has(safeDecode(key)) ? `${key}=${redactCensor}` : pair
    })
  return `${url.slice(0, queryStart)}?${pairs.join('&')}`
}

/** Replace the values of private query parameters in a parsed query object. */
export function redactQuery(query: unknown): unknown {
  if (!query || typeof query !== 'object') return query
  return Object.fromEntries(
    Object.entries(query).map(([key, value]) => [
      key,
      PRIVATE_QUERY_PARAMS.has(key) ? redactCensor : value,
    ]),
  )
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
