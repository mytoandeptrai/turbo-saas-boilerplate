import { Injectable, ServiceUnavailableException } from '@nestjs/common'

import type {
  DataRequest,
  DataSourcePort,
} from '@/modules/marketplace/application/ports/data-source.port'

const ORIGIN: Record<string, string> = {
  A: 'internal-generator',
  B: 'licensed-dataset',
  C: 'third-party-api',
}

/**
 * Sandbox data source: serves the product's sample payload instead of calling
 * the upstream, so merchant-supplied URLs are never fetched by the server.
 * `?simulate=upstream_error` forces a failure to exercise the no-charge path.
 */
@Injectable()
export class SandboxDataSource implements DataSourcePort {
  fetch(request: DataRequest): Promise<unknown> {
    if (request.query['simulate'] === 'upstream_error') {
      return Promise.reject(new ServiceUnavailableException('Upstream data source unavailable'))
    }
    return Promise.resolve({
      product: request.slug,
      origin: ORIGIN[request.source ?? ''] ?? 'merchant-api',
      generatedAt: new Date().toISOString(),
      data: request.sample ?? {},
    })
  }
}
