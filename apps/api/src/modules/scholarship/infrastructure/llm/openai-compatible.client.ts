import { LlmValidationError } from '@/modules/scholarship/application/ports/llm-extractor.port'
import {
  EXTRACTION_SYSTEM_PROMPT,
  extractionSchema,
} from '@/modules/scholarship/infrastructure/llm/extraction.schema'
import { LlmTransportError } from '@/modules/scholarship/infrastructure/llm/llm-transport.error'

import type {
  ExtractedScholarship,
  LlmProviderName,
} from '@/modules/scholarship/application/ports/llm-extractor.port'

export interface LlmProviderConfig {
  provider: LlmProviderName
  baseUrl: string
  apiKey: string
  model: string
  timeoutMs: number
  headers?: Record<string, string>
}

interface ChatCompletionResponse {
  choices?: { message?: { content?: string | null } }[]
}

/** Strips the Markdown code fence some models wrap around JSON. */
function unwrapJson(content: string): string {
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(content.trim())
  return fenced?.[1] ?? content.trim()
}

/**
 * Scholarship extraction against one OpenAI-compatible chat completions endpoint.
 */
export class OpenAiCompatibleClient {
  constructor(
    readonly config: LlmProviderConfig,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  get provider(): LlmProviderName {
    return this.config.provider
  }

  async extract(content: string, sourceUrl: string): Promise<ExtractedScholarship[]> {
    const raw = await this.complete(content, sourceUrl)

    let json: unknown
    try {
      json = JSON.parse(unwrapJson(raw))
    } catch {
      throw new LlmValidationError(`${this.provider}: response is not valid JSON`)
    }

    const parsed = extractionSchema.safeParse(json)
    if (!parsed.success) {
      const issues = parsed.error.issues
        .slice(0, 5)
        .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
        .join('; ')
      throw new LlmValidationError(`${this.provider}: ${issues}`)
    }
    return parsed.data.scholarships
  }

  private async complete(content: string, sourceUrl: string): Promise<string> {
    const { baseUrl, apiKey, model, timeoutMs, headers } = this.config

    let response: Response
    try {
      response = await this.fetchFn(`${baseUrl.replace(/\/+$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          ...headers,
        },
        body: JSON.stringify({
          model,
          temperature: 0,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: EXTRACTION_SYSTEM_PROMPT },
            { role: 'user', content: `Source URL: ${sourceUrl}\n\nPage content:\n${content}` },
          ],
        }),
        signal: AbortSignal.timeout(timeoutMs),
      })
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError'
      throw new LlmTransportError(
        timedOut
          ? `${this.provider}: timed out after ${timeoutMs}ms`
          : `${this.provider}: ${error instanceof Error ? error.message : 'request failed'}`,
        null,
      )
    }

    if (!response.ok) {
      throw new LlmTransportError(`${this.provider}: HTTP ${response.status}`, response.status)
    }

    const body = (await response.json()) as ChatCompletionResponse
    const message = body.choices?.[0]?.message?.content
    if (!message) {
      throw new LlmValidationError(`${this.provider}: empty completion`)
    }
    return message
  }
}
