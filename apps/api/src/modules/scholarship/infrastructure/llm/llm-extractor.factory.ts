import { randomUUID } from 'node:crypto'

import { LlmProviderName } from '@/modules/scholarship/application/ports/llm-extractor.port'
import { FallbackLlmExtractor } from '@/modules/scholarship/infrastructure/llm/fallback-llm-extractor'
import { OpenAiCompatibleClient } from '@/modules/scholarship/infrastructure/llm/openai-compatible.client'

import type { Env } from '@/app/config/env.schema'
import type { ConfigService } from '@nestjs/config'

export const LLM_CLIENTS = Symbol('LLM_CLIENTS')

/**
 * Gemini first, then DeepSeek, Coarena, CrowLLM and Numes as fallbacks;
 * a provider without an API key is left out.
 */
export function createLlmClients(config: ConfigService<Env, true>): OpenAiCompatibleClient[] {
  const timeoutMs = config.get('LLM_TIMEOUT_MS', { infer: true })
  const geminiKey = config.get('GEMINI_API_KEY', { infer: true })
  const deepseekKey = config.get('AGNES_API_KEY', { infer: true })

  const clients: OpenAiCompatibleClient[] = []
  if (geminiKey) {
    clients.push(
      new OpenAiCompatibleClient({
        provider: LlmProviderName.GEMINI,
        baseUrl: config.get('GEMINI_BASE_URL', { infer: true }),
        apiKey: geminiKey,
        model: config.get('GEMINI_MODEL', { infer: true }),
        timeoutMs,
        // Unbounded thinking made single-page extractions take minutes
        reasoningEffort: 'low',
      }),
    )
  }
  if (deepseekKey) {
    clients.push(
      new OpenAiCompatibleClient({
        provider: LlmProviderName.DEEPSEEK,
        baseUrl: config.get('LLM_BASE_URL', { infer: true }),
        apiKey: deepseekKey,
        model: config.get('LLM_MODEL', { infer: true }),
        timeoutMs,
        // The OpenCode gateway rejects requests without a session id
        headers: { 'x-opencode-session': randomUUID() },
      }),
    )
  }

  const gateways = [
    { provider: LlmProviderName.COARENA, prefix: 'COARENA' },
    { provider: LlmProviderName.CROWLLM, prefix: 'CROWLLM' },
    { provider: LlmProviderName.NUMES, prefix: 'NUMES' },
  ] as const
  for (const { provider, prefix } of gateways) {
    const apiKey = config.get(`${prefix}_API_KEY`, { infer: true })
    if (apiKey) {
      clients.push(
        new OpenAiCompatibleClient({
          provider,
          baseUrl: config.get(`${prefix}_BASE_URL`, { infer: true }),
          apiKey,
          model: config.get(`${prefix}_MODEL`, { infer: true }),
          timeoutMs,
        }),
      )
    }
  }
  return clients
}

export function createLlmExtractor(clients: OpenAiCompatibleClient[]): FallbackLlmExtractor {
  return new FallbackLlmExtractor(clients)
}
