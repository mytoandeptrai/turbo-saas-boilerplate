import { Injectable } from '@nestjs/common'

import { htmlToText } from '@/modules/scholarship/infrastructure/crawler/html-to-text'
import { withRetry } from '@/modules/scholarship/infrastructure/crawler/retry'
import {
  assertPublicUrl,
  UnsafeUrlError,
} from '@/modules/scholarship/infrastructure/crawler/url-guard'

import type {
  FetchedPage,
  PageFetcher,
} from '@/modules/scholarship/application/ports/page-fetcher.port'

const FETCH_TIMEOUT_MS = 30_000
const FETCH_ATTEMPTS = 3
const FETCH_BASE_DELAY_MS = 1000
const MAX_REDIRECTS = 5
const USER_AGENT = 'Mozilla/5.0 (compatible; ScholarshipIntelligenceBot/1.0)'

/** Rate limits, server errors and network failures are worth another attempt. */
function isRetryable(error: unknown): boolean {
  if (error instanceof UnsafeUrlError) return false
  const status = (error as { status?: unknown }).status
  return typeof status !== 'number' || status === 429 || status >= 500
}

/** Follows redirects by hand so every hop is checked against the URL guard. */
async function fetchPublic(url: string): Promise<Response> {
  let target = url
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicUrl(target)
    const response = await fetch(target, {
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'text/html,application/xml;q=0.9,*/*;q=0.8',
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    })
    const location = response.headers.get('location')
    if (response.status < 300 || response.status >= 400 || !location) return response
    await response.body?.cancel()
    target = new URL(location, target).toString()
  }
  throw new UnsafeUrlError(url, 'too many redirects')
}

/** Downloads a public URL as text, retrying transient failures. */
export async function fetchText(url: string): Promise<string> {
  return withRetry(
    async () => {
      const response = await fetchPublic(url)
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
