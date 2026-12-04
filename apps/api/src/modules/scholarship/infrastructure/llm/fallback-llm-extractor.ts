import { Logger } from '@nestjs/common'

import { LlmValidationError } from '@/modules/scholarship/application/ports/llm-extractor.port'

import type {
  ExtractedScholarship,
  ILlmExtractor,
  LlmExtractionResult,
  LlmProviderName,
} from '@/modules/scholarship/application/ports/llm-extractor.port'

export interface LlmClient {
  readonly provider: LlmProviderName
  extract(content: string, sourceUrl: string): Promise<ExtractedScholarship[]>
}

const logger = new Logger('FallbackLlmExtractor')

/**
 * Tries each provider in order and moves to the next one on any failure
 * (rate limit, timeout, transport error or output that fails validation).
 */
export async function firstSuccessful<TClient extends { provider: LlmProviderName }, TData>(
  clients: TClient[],
  sourceUrl: string,
  call: (client: TClient) => Promise<TData>,
): Promise<{ provider: LlmProviderName; data: TData }> {
  if (clients.length === 0) {
    throw new Error('No LLM provider is configured (set GEMINI_API_KEY or another provider key)')
  }

  const failures: string[] = []
  let allInvalid = true
  for (const client of clients) {
    try {
      return { provider: client.provider, data: await call(client) }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      failures.push(message)
      allInvalid &&= error instanceof LlmValidationError
      logger.warn(`Extraction failed for ${sourceUrl}: ${message}`)
    }
  }

  const summary = failures.join(' | ')
  throw allInvalid ? new LlmValidationError(summary) : new Error(summary)
}

export class FallbackLlmExtractor implements ILlmExtractor {
  constructor(private readonly clients: LlmClient[]) {}

  async extract(content: string, sourceUrl: string): Promise<LlmExtractionResult> {
    const { provider, data } = await firstSuccessful(this.clients, sourceUrl, (client) =>
      client.extract(content, sourceUrl),
    )
    return { provider, scholarships: data }
  }
}
