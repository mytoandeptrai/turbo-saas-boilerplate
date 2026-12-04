import { describe, expect, it, vi } from 'vitest'

import { LlmValidationError } from '@/modules/scholarship/application/ports/llm-extractor.port'
import { FallbackLlmExtractor } from '@/modules/scholarship/infrastructure/llm/fallback-llm-extractor'
import { LlmTransportError } from '@/modules/scholarship/infrastructure/llm/llm-transport.error'

import type { LlmProviderName } from '@/modules/scholarship/application/ports/llm-extractor.port'

function client(provider: LlmProviderName) {
  return { provider, extract: vi.fn() }
}

describe('fallbackLlmExtractor', () => {
  it('uses the primary provider when it succeeds', async () => {
    const gemini = client('GEMINI')
    const deepseek = client('DEEPSEEK')
    gemini.extract.mockResolvedValue([])

    const result = await new FallbackLlmExtractor([gemini, deepseek]).extract('page', 'https://x')

    expect(result).toEqual({ provider: 'GEMINI', scholarships: [] })
    expect(deepseek.extract).not.toHaveBeenCalled()
  })

  it.each([
    ['a rate limit', new LlmTransportError('GEMINI: HTTP 429', 429)],
    ['a timeout', new LlmTransportError('GEMINI: timed out after 250000ms', null)],
    ['invalid output', new LlmValidationError('GEMINI: countryCode: invalid')],
  ])('fails over to the fallback provider on %s', async (_label, error) => {
    const gemini = client('GEMINI')
    const deepseek = client('DEEPSEEK')
    gemini.extract.mockRejectedValue(error)
    deepseek.extract.mockResolvedValue([])

    const result = await new FallbackLlmExtractor([gemini, deepseek]).extract('page', 'https://x')

    expect(result.provider).toBe('DEEPSEEK')
    expect(deepseek.extract).toHaveBeenCalledWith('page', 'https://x')
  })

  it('throws LlmValidationError when every provider returned invalid output', async () => {
    const gemini = client('GEMINI')
    const deepseek = client('DEEPSEEK')
    gemini.extract.mockRejectedValue(new LlmValidationError('GEMINI: bad'))
    deepseek.extract.mockRejectedValue(new LlmValidationError('DEEPSEEK: bad'))

    await expect(
      new FallbackLlmExtractor([gemini, deepseek]).extract('page', 'https://x'),
    ).rejects.toThrow(LlmValidationError)
  })

  it('throws a plain error naming every failure when a provider was unreachable', async () => {
    const gemini = client('GEMINI')
    const deepseek = client('DEEPSEEK')
    gemini.extract.mockRejectedValue(new LlmValidationError('GEMINI: bad'))
    deepseek.extract.mockRejectedValue(new LlmTransportError('DEEPSEEK: HTTP 401', 401))

    const attempt = new FallbackLlmExtractor([gemini, deepseek]).extract('page', 'https://x')

    await expect(attempt).rejects.not.toBeInstanceOf(LlmValidationError)
    await expect(attempt).rejects.toThrow('GEMINI: bad | DEEPSEEK: HTTP 401')
  })

  it('throws when no provider is configured', async () => {
    await expect(new FallbackLlmExtractor([]).extract('page', 'https://x')).rejects.toThrow(
      'No LLM provider is configured',
    )
  })
})
