import { lookup } from 'node:dns'
import { request as httpsRequest } from 'node:https'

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

type LookupCallback = (
  error: NodeJS.ErrnoException | null,
  address: string | { address: string; family: number }[],
  family?: number,
) => void

/**
 * DNS lookup of the connection itself: the socket only ever connects to an
 * address checked here, so a name cannot resolve to something else in between.
 */
function publicLookup(hostname: string, options: object, callback: LookupCallback): void {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, [])
    if (addresses.length === 0 || addresses.some(({ address }) => isInternalAddress(address))) {
      return callback(new Error('Upstream host resolves to an internal address'), [])
    }
    const wantsAll = (options as { all?: boolean }).all === true
    const [first] = addresses
    if (wantsAll || !first) return callback(null, addresses)
    callback(null, first.address, first.family)
  })
}

/**
 * Real upstream (UPSTREAM_MODE=http): one GET with the product's timeout.
 * The URL is checked again at call time, redirects are not followed, and the
 * body is cut off at the size limit while it is being read.
 */
@Injectable()
export class HttpDataSource implements DataSourcePort {
  async fetch(request: DataRequest): Promise<unknown> {
    const issue = upstreamUrlIssue(request.upstreamUrl)
    if (issue) throw new Error(issue)
    const url = new URL(request.upstreamUrl)
    for (const [name, value] of Object.entries(request.query)) url.searchParams.append(name, value)

    const body = await this.#get(url, request)
    try {
      return JSON.parse(body) as unknown
    } catch {
      throw new Error('Upstream did not answer with JSON')
    }
  }

  #get(url: URL, request: DataRequest): Promise<string> {
    return new Promise((resolve, reject) => {
      const call = httpsRequest(
        url,
        {
          method: 'GET',
          headers: {
            'accept': 'application/json',
            // The body is parsed as received, so it must not come compressed
            'accept-encoding': 'identity',
            'user-agent': 'agent-marketplace-gateway',
            ...request.headers,
          },
          lookup: publicLookup as never,
          signal: AbortSignal.timeout(request.timeoutMs),
        },
        (response) => {
          const status = response.statusCode ?? 0
          // A redirect could lead anywhere, including inside the network
          if (status < 200 || status >= 300) {
            response.resume()
            reject(new Error(`Upstream answered ${status}`))
            return
          }
          const chunks: Buffer[] = []
          let size = 0
          response.on('data', (chunk: Buffer) => {
            size += chunk.length
            if (size > MAX_BODY_BYTES) {
              call.destroy(new Error('Upstream response is too large'))
              return
            }
            chunks.push(chunk)
          })
          response.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
          response.on('error', reject)
        },
      )
      call.on('error', reject)
      call.end()
    })
  }
}
