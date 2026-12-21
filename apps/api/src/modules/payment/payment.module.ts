import { Global, Module } from '@nestjs/common'

import { SandboxFacilitator } from '@/modules/payment/infrastructure/adapters/sandbox-facilitator'
import { FACILITATOR_PORT } from '@/shared-kernel/application/ports/facilitator.port'

/**
 * Payment context: the Signet facilitator (wallets, payment verification,
 * settlement and transfers). The sandbox adapter is wired here; swapping in
 * the real facilitator only changes this module.
 */
@Global() // @global-approved: FACILITATOR_PORT is consumed by gateway, commerce, credit, ledger and merchant
@Module({
  providers: [{ provide: FACILITATOR_PORT, useClass: SandboxFacilitator }],
  exports: [FACILITATOR_PORT],
})
export class PaymentModule {}
