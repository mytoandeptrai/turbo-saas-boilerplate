import { Module } from '@nestjs/common'

import { DATA_SOURCE_PORT } from '@/modules/gateway/application/ports/data-source.port'
import { GatewayService } from '@/modules/gateway/application/services/gateway.service'
import { SandboxDataSource } from '@/modules/gateway/infrastructure/adapters/sandbox-data-source'
import { GatewayController } from '@/modules/gateway/presentation/controllers/gateway.controller'

/**
 * Gateway context: the x402 pay-per-call flow for data APIs —
 * 402 challenge, payment verification, data delivery, settlement and receipt.
 */
@Module({
  controllers: [GatewayController],
  providers: [GatewayService, { provide: DATA_SOURCE_PORT, useClass: SandboxDataSource }],
})
export class GatewayModule {}
