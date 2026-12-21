import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { DATA_SOURCE_PORT } from '@/modules/gateway/application/ports/data-source.port'
import { GatewayService } from '@/modules/gateway/application/services/gateway.service'
import { X402Service } from '@/modules/gateway/application/services/x402.service'
import { HttpDataSource } from '@/modules/gateway/infrastructure/adapters/http-data-source'
import { SandboxDataSource } from '@/modules/gateway/infrastructure/adapters/sandbox-data-source'
import { GatewayController } from '@/modules/gateway/presentation/controllers/gateway.controller'

import type { Env } from '@/app/config/env.schema'
import type { DataSourcePort } from '@/modules/gateway/application/ports/data-source.port'

/**
 * Gateway context: the x402 pay-per-call flow for data APIs —
 * 402 challenge, payment verification, data delivery, settlement and receipt.
 */
@Module({
  controllers: [GatewayController],
  providers: [
    GatewayService,
    X402Service,
    {
      provide: DATA_SOURCE_PORT,
      inject: [ConfigService],
      // The mock upstream exists only while UPSTREAM_MODE=mock
      useFactory: (config: ConfigService<Env, true>): DataSourcePort =>
        config.get('UPSTREAM_MODE', { infer: true }) === 'mock'
          ? new SandboxDataSource()
          : new HttpDataSource(),
    },
  ],
})
export class GatewayModule {}
