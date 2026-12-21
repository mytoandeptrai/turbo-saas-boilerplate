import { lookup } from 'node:dns/promises'

import { Injectable } from '@nestjs/common'

import {
  isInternalAddress,
  upstreamUrlIssue,
} from '@/shared-kernel/domain/value-objects/upstream-url'

import type {
  DataRequest,
  DataSourcePort,
} from '@/modules/gateway/application/ports/data-source.port'

const MAX_BODY_BYTES = 5 * 1024 * 1024

/**
 * Real upstream (UPSTREAM_MODE=http): one GET with the product's timeout.
 * The URL is checked again at call time, and so is every address its host
 * resolves to, so a public name cannot be pointed at an internal service.
 */
@Injectable()
export class HttpDataSource implements DataSourcePort {
  async fetch(request: DataRequest): Promise<unknown> {
    const issue = upstreamUrlIssue(request.upstreamUrl)
    if (issue) throw new Error(issue)
    const url = new URL(request.upstreamUrl)
    for (const [name, value] of Object.entries(request.query)) url.searchParams.append(name, value)

    const addresses = await lookup(url.hostname, { all: true })
    if (addresses.length === 0 || addresses.some(({ address }) => isInternalAddress(address))) {
      throw new Error('Upstream host resolves to an internal address')
    }

    const response = await fetch(url, {
      method: 'GET',
      headers: { accept: 'application/json', ...request.headers },
      // A redirect could lead anywhere, including inside the network
      redirect: 'error',
      signal: AbortSignal.timeout(request.timeoutMs),
    })
    if (!response.ok) throw new Error(`Upstream answered ${response.status}`)
    const body = await response.text()
    if (body.length > MAX_BODY_BYTES) throw new Error('Upstream response is too large')
    try {
      return JSON.parse(body) as unknown
    } catch {
      throw new Error('Upstream did not answer with JSON')
    }
  }
}
