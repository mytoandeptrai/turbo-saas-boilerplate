import { describe, expect, it } from 'vitest'

import { createLlmClients } from '@/modules/scholarship/infrastructure/llm/llm-extractor.factory'

import type { Env } from '@/app/config/env.schema'
import type { ConfigService } from '@nestjs/config'

function configOf(values: Record<string, string | number>): ConfigService<Env, true> {
  return { get: (key: string) => values[key] } as unknown as ConfigService<Env, true>
}

const BASE = {
  LLM_TIMEOUT_MS: 1000,
  GEMINI_BASE_URL: 'https://gemini.test/v1',
  GEMINI_MODEL: 'gemini',
  LLM_BASE_URL: 'https://deepseek.test/v1',
  LLM_MODEL: 'deepseek',
  COARENA_BASE_URL: 'https://coarena.test/v1',
  COARENA_MODEL: 'coarena-model',
  CROWLLM_BASE_URL: 'https://crowllm.test/v1',
  CROWLLM_MODEL: 'crowllm-model',
  NUMES_BASE_URL: 'https://numes.test/v1',
  NUMES_MODEL: 'numes-model',
}

describe('createLlmClients', () => {
  it('orders providers Gemini, DeepSeek, Coarena, CrowLLM, Numes', () => {
    const clients = createLlmClients(
      configOf({
        ...BASE,
        NUMES_API_KEY: 'n',
        CROWLLM_API_KEY: 'c',
        COARENA_API_KEY: 'a',
        AGNES_API_KEY: 'd',
        GEMINI_API_KEY: 'g',
      }),
    )

    expect(clients.map((client) => client.provider)).toEqual([
      'GEMINI',
      'DEEPSEEK',
      'COARENA',
      'CROWLLM',
      'NUMES',
    ])
  })

  it('leaves out providers without an API key', () => {
    const clients = createLlmClients(configOf({ ...BASE, CROWLLM_API_KEY: 'c' }))

    expect(clients).toHaveLength(1)
    expect(clients[0]?.config).toMatchObject({
      provider: 'CROWLLM',
      baseUrl: 'https://crowllm.test/v1',
      model: 'crowllm-model',
      apiKey: 'c',
    })
  })

  it('returns no client when nothing is configured', () => {
    expect(createLlmClients(configOf(BASE))).toEqual([])
  })
})
