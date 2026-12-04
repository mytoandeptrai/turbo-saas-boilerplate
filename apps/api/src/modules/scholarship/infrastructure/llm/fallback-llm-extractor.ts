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

/**
 * Tries each provider in order and moves to the next one on any failure
 * (rate limit, timeout, transport error or output that fails validation).
 */
export class FallbackLlmExtractor implements ILlmExtractor {
  private readonly logger = new Logger(FallbackLlmExtractor.name)

  constructor(private readonly clients: LlmClient[]) {}

  async extract(content: string, sourceUrl: string): Promise<LlmExtractionResult> {
    if (this.clients.length === 0) {
      throw new Error('No LLM provider is configured (set GEMINI_API_KEY or AGNES_API_KEY)')
    }

    const failures: string[] = []
    let allInvalid = true
    for (const client of this.clients) {
      try {
        const scholarships = await client.extract(content, sourceUrl)
        return { provider: client.provider, scholarships }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        failures.push(message)
        allInvalid &&= error instanceof LlmValidationError
        this.logger.warn(`Extraction failed for ${sourceUrl}: ${message}`)
      }
    }

    const summary = failures.join(' | ')
    throw allInvalid ? new LlmValidationError(summary) : new Error(summary)
  }
}
