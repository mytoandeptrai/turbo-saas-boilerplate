import { describe, expect, it, vi } from 'vitest'

import { withRetry } from '@/modules/scholarship/infrastructure/crawler/retry'

describe('withRetry', () => {
  const sleep = vi.fn<(ms: number) => Promise<void>>().mockResolvedValue()
  const options = { attempts: 3, baseDelayMs: 100, shouldRetry: () => true, sleep }

  it('returns the first successful result after retrying with exponential backoff', async () => {
    sleep.mockClear()
    const operation = vi
      .fn()
      .mockRejectedValueOnce(new Error('503'))
      .mockRejectedValueOnce(new Error('503'))
      .mockResolvedValue('ok')

    await expect(withRetry(operation, options)).resolves.toBe('ok')
    expect(sleep.mock.calls).toEqual([[100], [200]])
  })

  it('gives up after the configured number of attempts', async () => {
    const operation = vi.fn().mockRejectedValue(new Error('503'))

    await expect(withRetry(operation, options)).rejects.toThrow('503')
    expect(operation).toHaveBeenCalledTimes(3)
  })

  it('does not retry errors that are not retryable', async () => {
    const operation = vi.fn().mockRejectedValue(new Error('404'))

    await expect(withRetry(operation, { ...options, shouldRetry: () => false })).rejects.toThrow(
      '404',
    )
    expect(operation).toHaveBeenCalledTimes(1)
  })
})
