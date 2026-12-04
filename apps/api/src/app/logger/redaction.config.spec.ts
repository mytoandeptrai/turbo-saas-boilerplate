import { describe, expect, it } from 'vitest'

import { redactQuery, redactUrl } from './redaction.config.js'

describe('redactUrl', () => {
  it('should hide match-profile values and keep the other parameters', () => {
    expect(redactUrl('/api/scholarships?page=2&gpa=3.2&gpaScale=4&age=31&countryCode=DE')).toBe(
      '/api/scholarships?page=2&gpa=[REDACTED]&gpaScale=[REDACTED]&age=[REDACTED]&countryCode=DE',
    )
  })

  it('should hide a profile parameter whose name is percent-encoded', () => {
    expect(redactUrl('/api/scholarships?%61ge=31')).toBe('/api/scholarships?%61ge=[REDACTED]')
  })

  it('should leave a URL without a query string unchanged', () => {
    expect(redactUrl('/api/scholarships/chevening')).toBe('/api/scholarships/chevening')
    expect(redactUrl(undefined)).toBeUndefined()
  })
})

describe('redactQuery', () => {
  it('should hide match-profile values in a parsed query', () => {
    expect(redactQuery({ age: '31', ielts: '6.5', page: '1' })).toEqual({
      age: '[REDACTED]',
      ielts: '[REDACTED]',
      page: '1',
    })
  })

  it('should pass through a missing query', () => {
    expect(redactQuery(undefined)).toBeUndefined()
  })
})
