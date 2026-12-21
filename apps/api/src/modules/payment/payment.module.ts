import { Global, Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { AesSecretCipher } from '@/modules/payment/infrastructure/adapters/aes-secret-cipher'
import { MockSignetClient } from '@/modules/payment/infrastructure/adapters/mock-signet-client'
import { SandboxFacilitator } from '@/modules/payment/infrastructure/adapters/sandbox-facilitator'
import { FACILITATOR_PORT } from '@/shared-kernel/application/ports/facilitator.port'
import { SECRET_CIPHER } from '@/shared-kernel/application/ports/secret-cipher.port'
import { SIGNET_CLIENT } from '@/shared-kernel/application/ports/signet-client.port'

import type { Env } from '@/app/config/env.schema'
import type { FacilitatorPort } from '@/shared-kernel/application/ports/facilitator.port'
import type { SignetClient } from '@/shared-kernel/application/ports/signet-client.port'

/**
 * Payment context: everything that talks to Signet.
 * SIGNET_MODE picks the SignetClient; the sandbox facilitator stays as the demo agent wallet.
 */
@Global() // @global-approved: SIGNET_CLIENT, FACILITATOR_PORT and SECRET_CIPHER are consumed by merchant, catalog, gateway, commerce, credit and ledger
@Module({
  providers: [
    {
      provide: SIGNET_CLIENT,
      inject: [ConfigService, FACILITATOR_PORT],
      useFactory: (config: ConfigService<Env, true>, wallet: FacilitatorPort): SignetClient => {
        if (config.get('SIGNET_MODE', { infer: true }) === 'mock')
          return new MockSignetClient(wallet)
        // Plug the Signet SDK adapter in here; it only has to implement SignetClient
        throw new Error(
          'SIGNET_MODE=live is not available yet: only the mock client is implemented',
        )
      },
    },
    { provide: FACILITATOR_PORT, useClass: SandboxFacilitator },
    { provide: SECRET_CIPHER, useClass: AesSecretCipher },
  ],
  exports: [SIGNET_CLIENT, FACILITATOR_PORT, SECRET_CIPHER],
})
export class PaymentModule {}
