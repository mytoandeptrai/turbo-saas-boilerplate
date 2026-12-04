import { Injectable } from '@nestjs/common'

import { htmlToText } from '@/modules/scholarship/infrastructure/crawler/html-to-text'
import { withRetry } from '@/modules/scholarship/infrastructure/crawler/retry'

import type {
  FetchedPage,
  PageFetcher,
} from '@/modules/scholarship/application/ports/page-fetcher.port'

const FETCH_TIMEOUT_MS = 30_000
const FETCH_ATTEMPTS = 3
const FETCH_BASE_DELAY_MS = 1000
const USER_AGENT = 'Mozilla/5.0 (compatible; ScholarshipIntelligenceBot/1.0)'

/** Rate limits, server errors and network failures are worth another attempt. */
function isRetryable(error: unknown): boolean {
  const status = (error as { status?: unknown }).status
  return typeof status !== 'number' || status === 429 || status >= 500
}

/** Downloads a URL as text, retrying transient failures. */
export async function fetchText(url: string): Promise<string> {
  return withRetry(
    async () => {
      const response = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
          'Accept': 'text/html,application/xml;q=0.9,*/*;q=0.8',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      })
      if (!response.ok) {
        throw Object.assign(new Error(`HTTP ${response.status}`), { status: response.status })
      }
      return response.text()
    },
    { attempts: FETCH_ATTEMPTS, baseDelayMs: FETCH_BASE_DELAY_MS, shouldRetry: isRetryable },
  )
}

@Injectable()
export class HttpPageFetcher implements PageFetcher {
  async fetch(url: string): Promise<FetchedPage> {
    const text = htmlToText(await fetchText(url))
    if (!text) throw new Error('Page has no readable text')
    return { url, text }
  }
}
