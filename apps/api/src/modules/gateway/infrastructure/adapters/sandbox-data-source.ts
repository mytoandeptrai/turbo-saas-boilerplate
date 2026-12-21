import { setTimeout as sleep } from 'node:timers/promises'

import { Injectable } from '@nestjs/common'

import type {
  DataRequest,
  DataSourcePort,
} from '@/modules/gateway/application/ports/data-source.port'

const ORIGIN: Record<string, string> = {
  A: 'internal-generator',
  B: 'licensed-dataset',
  C: 'third-party-api',
}

const hasPayload = (sample: unknown) =>
  sample !== null && sample !== undefined && Object.keys(sample).length > 0

/**
 * Mock upstream (UPSTREAM_MODE=mock): answers in-process, so no upstream URL is
 * ever fetched. Failures can be provoked to exercise the no-charge path:
 * an upstream URL containing "/fail" (or `?simulate=upstream_error`) errors,
 * one containing "/timeout" hangs until the product's timeout.
 */
@Injectable()
export class SandboxDataSource implements DataSourcePort {
  async fetch(request: DataRequest): Promise<unknown> {
    if (request.upstreamUrl.includes('/timeout')) {
      await sleep(request.timeoutMs)
      throw new Error('Upstream timed out')
    }
    if (request.upstreamUrl.includes('/fail') || request.query['simulate'] === 'upstream_error') {
      throw new Error('Upstream data source unavailable')
    }
    return {
      product: request.slug,
      origin: ORIGIN[request.source ?? ''] ?? 'merchant-api',
      generatedAt: new Date().toISOString(),
      ...(request.value === undefined ? {} : { value: request.value }),
      // A product listed without a sample still answers with something an agent can read
      data: hasPayload(request.sample)
        ? request.sample
        : {
            note: 'Mock upstream response: UPSTREAM_MODE=mock does not call the real upstream',
            ...(request.value === undefined ? {} : { value: request.value }),
            query: request.query,
          },
    }
  }
}
