import { describe, expect, it, vi } from 'vitest'

import { LlmValidationError } from '@/modules/scholarship/application/ports/llm-extractor.port'
import { LlmTransportError } from '@/modules/scholarship/infrastructure/llm/llm-transport.error'
import { OpenAiCompatibleClient } from '@/modules/scholarship/infrastructure/llm/openai-compatible.client'

const CONFIG = {
  provider: 'GEMINI',
  baseUrl: 'https://llm.example/v1/',
  apiKey: 'test-key',
  model: 'test-model',
  timeoutMs: 1000,
  retryDelayMs: 0,
} as const

const VALID = {
  title: 'Stipendium Hungaricum',
  provider: 'GOVERNMENT',
  countryCode: 'hu',
  fundingType: 'FULL_RIDE',
  currency: 'huf',
  degreeLevels: ['BACHELOR', 'MASTER'],
  coversTuition: true,
  tuitionCoveragePercent: 100,
  coversAccommodation: true,
  monthlyStipendAmount: 43_700,
  coversHealthInsurance: true,
  coversAirfare: false,
  deadline: '2027-01-15',
  requiresNomination: true,
}

function completion(content: string, status = 200) {
  return vi
    .fn<typeof fetch>()
    .mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status }),
    )
}

describe('openAiCompatibleClient', () => {
  it('posts a JSON-mode chat completion with the bearer key', async () => {
    const fetchFn = completion('{"scholarships": []}')

    await new OpenAiCompatibleClient(CONFIG, fetchFn).extract('page text', 'https://x')

    const [url, init] = fetchFn.mock.calls[0]!
    const body = JSON.parse(init!.body as string)
    expect(url).toBe('https://llm.example/v1/chat/completions')
    expect((init!.headers as Record<string, string>).Authorization).toBe('Bearer test-key')
    expect(body.model).toBe('test-model')
    expect(body.response_format).toEqual({ type: 'json_object' })
    expect(body.messages[1].content).toContain('page text')
  })

  it('normalizes codes and fills omitted optional fields with null', async () => {
    const fetchFn = completion(JSON.stringify({ scholarships: [VALID] }))

    const [scholarship] = await new OpenAiCompatibleClient(CONFIG, fetchFn).extract('p', 'u')

    expect(scholarship).toMatchObject({
      countryCode: 'HU',
      currency: 'HUF',
      description: null,
      applicationStart: null,
      minGpa: null,
      minIelts: null,
    })
  })

  it('accepts JSON wrapped in a Markdown code fence', async () => {
    const fetchFn = completion('```json\n{"scholarships": []}\n```')

    await expect(new OpenAiCompatibleClient(CONFIG, fetchFn).extract('p', 'u')).resolves.toEqual([])
  })

  it.each([
    ['a non-JSON answer', 'Sorry, I cannot help.'],
    [
      'a three-letter country code',
      JSON.stringify({ scholarships: [{ ...VALID, countryCode: 'HUN' }] }),
    ],
    [
      'an unknown funding type',
      JSON.stringify({ scholarships: [{ ...VALID, fundingType: 'FREE' }] }),
    ],
    [
      'a money amount given as text',
      JSON.stringify({ scholarships: [{ ...VALID, monthlyStipendAmount: '43,700 HUF' }] }),
    ],
    [
      'a coverage percent above 100',
      JSON.stringify({ scholarships: [{ ...VALID, tuitionCoveragePercent: 150 }] }),
    ],
    ['a malformed date', JSON.stringify({ scholarships: [{ ...VALID, deadline: '15 Jan 2027' }] })],
    ['a GPA without its scale', JSON.stringify({ scholarships: [{ ...VALID, minGpa: 3 }] })],
    [
      'a GPA above its scale',
      JSON.stringify({ scholarships: [{ ...VALID, minGpa: 7, gpaScale: 4 }] }),
    ],
  ])('rejects %s with LlmValidationError', async (_label, content) => {
    const fetchFn = completion(content)

    await expect(new OpenAiCompatibleClient(CONFIG, fetchFn).extract('p', 'u')).rejects.toThrow(
      LlmValidationError,
    )
  })

  it('treats benefits the model left null as not covered', async () => {
    const fetchFn = completion(
      JSON.stringify({
        scholarships: [
          {
            ...VALID,
            tuitionCoveragePercent: null,
            coversAccommodation: null,
            coversAirfare: null,
          },
        ],
      }),
    )

    const [scholarship] = await new OpenAiCompatibleClient(CONFIG, fetchFn).extract('p', 'u')

    expect(scholarship).toMatchObject({
      tuitionCoveragePercent: 100,
      coversAccommodation: false,
      coversAirfare: false,
    })
  })

  it('converts a percentage GPA requirement to the 10-point scale', async () => {
    const fetchFn = completion(
      JSON.stringify({ scholarships: [{ ...VALID, minGpa: 80, gpaScale: 4 }] }),
    )

    const [scholarship] = await new OpenAiCompatibleClient(CONFIG, fetchFn).extract('p', 'u')

    expect(scholarship).toMatchObject({ minGpa: 8, gpaScale: 10 })
  })

  it('raises LlmTransportError carrying the HTTP status after retrying a rate limit', async () => {
    const fetchFn = completion('', 429)

    await expect(
      new OpenAiCompatibleClient(CONFIG, fetchFn).extract('p', 'u'),
    ).rejects.toMatchObject({ name: 'LlmTransportError', status: 429 })
    expect(fetchFn).toHaveBeenCalledTimes(3)
  })

  it('recovers when an overloaded provider answers on a later attempt', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(
        Response.json({ choices: [{ message: { content: '{"scholarships":[]}' } }] }),
      )

    await expect(new OpenAiCompatibleClient(CONFIG, fetchFn).extract('p', 'u')).resolves.toEqual([])
  })

  it('does not retry a rejected credential', async () => {
    const fetchFn = completion('', 401)

    await expect(new OpenAiCompatibleClient(CONFIG, fetchFn).extract('p', 'u')).rejects.toThrow()
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('raises LlmTransportError when the request times out', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new DOMException('The operation timed out', 'TimeoutError'))

    const attempt = new OpenAiCompatibleClient(CONFIG, fetchFn).extract('p', 'u')

    await expect(attempt).rejects.toThrow(LlmTransportError)
    await expect(attempt).rejects.toThrow('timed out after 1000ms')
  })
})
