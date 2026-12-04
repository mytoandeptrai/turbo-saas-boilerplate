import { ZodError } from 'zod'

import { LlmValidationError } from '@/modules/scholarship/application/ports/llm-extractor.port'
import { withRetry } from '@/modules/scholarship/infrastructure/crawler/retry'
import {
  EXTRACTION_SYSTEM_PROMPT,
  extractionSchema,
} from '@/modules/scholarship/infrastructure/llm/extraction.schema'
import { LlmTransportError } from '@/modules/scholarship/infrastructure/llm/llm-transport.error'

import type {
  ExtractedScholarship,
  LlmProviderName,
} from '@/modules/scholarship/application/ports/llm-extractor.port'
import type { ExtractionTask } from '@/shared-kernel/application/ports/page-extraction.port'

export interface LlmProviderConfig {
  provider: LlmProviderName
  baseUrl: string
  apiKey: string
  model: string
  timeoutMs: number
  /** Base backoff between attempts when the provider is rate limited or overloaded */
  retryDelayMs?: number
  headers?: Record<string, string>
  /** Caps hidden reasoning on thinking models; extraction needs little of it */
  reasoningEffort?: 'low' | 'medium' | 'high'
}

const MAX_ATTEMPTS = 3
const DEFAULT_RETRY_DELAY_MS = 2000

/** Rate limits and overload are transient, so they are worth another attempt. */
function isOverloaded(error: unknown): boolean {
  return error instanceof LlmTransportError && (error.status === 429 || error.status === 503)
}

interface ChatCompletionResponse {
  choices?: { message?: { content?: string | null } }[]
}

/** Strips the Markdown code fence some models wrap around JSON. */
function unwrapJson(content: string): string {
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(content.trim())
  return fenced?.[1] ?? content.trim()
}

/** The first few schema issues of a failed validation, or the plain error message. */
function describeIssues(error: unknown): string {
  if (error instanceof ZodError) {
    return error.issues
      .slice(0, 5)
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ')
  }
  return error instanceof Error ? error.message : String(error)
}

/**
 * Structured extraction against one OpenAI-compatible chat completions endpoint.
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
    const { scholarships } = await this.extractWith(
      { systemPrompt: EXTRACTION_SYSTEM_PROMPT, parse: (json) => extractionSchema.parse(json) },
      content,
      sourceUrl,
    )
    return scholarships
  }

  /** Runs any extraction task: one completion, parsed as JSON and validated by the task. */
  async extractWith<T>(task: ExtractionTask<T>, content: string, sourceUrl: string): Promise<T> {
    const raw = await withRetry(() => this.complete(task.systemPrompt, content, sourceUrl), {
      attempts: MAX_ATTEMPTS,
      baseDelayMs: this.config.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS,
      shouldRetry: isOverloaded,
    })

    let json: unknown
    try {
      json = JSON.parse(unwrapJson(raw))
    } catch {
      throw new LlmValidationError(`${this.provider}: response is not valid JSON`)
    }

    try {
      return task.parse(json)
    } catch (error) {
      throw new LlmValidationError(`${this.provider}: ${describeIssues(error)}`)
    }
  }

  private async complete(
    systemPrompt: string,
    content: string,
    sourceUrl: string,
  ): Promise<string> {
    const { baseUrl, apiKey, model, timeoutMs, headers, reasoningEffort } = this.config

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
          ...(reasoningEffort && { reasoning_effort: reasoningEffort }),
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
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
