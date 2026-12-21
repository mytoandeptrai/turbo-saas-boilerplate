import { TransactionHost } from '@nestjs-cls/transactional'
import { Inject, Injectable } from '@nestjs/common'
import { MpBusiness } from '@workspace/database'
import { IsNull, Not } from 'typeorm'

import { SECRET_CIPHER } from '@/shared-kernel/application/ports/secret-cipher.port'

import type { SecretCipher } from '@/shared-kernel/application/ports/secret-cipher.port'
import type {
  SignetKeyring,
  SignetSyncState,
  SignetSyncTarget,
} from '@/shared-kernel/application/ports/signet-keyring.port'
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'

@Injectable()
export class SignetKeyringImpl implements SignetKeyring {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
    @Inject(SECRET_CIPHER) private readonly cipher: SecretCipher,
  ) {}

  get #businesses() {
    return this.txHost.tx.getRepository(MpBusiness)
  }

  async listSyncTargets(): Promise<SignetSyncTarget[]> {
    const rows = await this.#businesses.find({
      where: { apiKeyEnc: Not(IsNull()) },
      order: { createdAt: 'ASC', id: 'ASC' },
    })
    const targets: SignetSyncTarget[] = []
    for (const row of rows) {
      const target = await this.#toTarget(row)
      if (target) targets.push(target)
    }
    return targets
  }

  async findSyncTarget(businessId: string): Promise<SignetSyncTarget | null> {
    const row = await this.#businesses.findOneBy({ id: businessId, apiKeyEnc: Not(IsNull()) })
    return row ? this.#toTarget(row) : null
  }

  async saveCursor(businessId: string, cursor: string): Promise<void> {
    await this.#businesses.update({ id: businessId }, { syncCursor: cursor })
  }

  async finishSync(businessId: string, error: string | null): Promise<void> {
    await this.#businesses.update(
      { id: businessId },
      { lastSyncedAt: new Date(), syncError: error },
    )
  }

  async syncStateOf(businessId: string): Promise<SignetSyncState> {
    const row = await this.#businesses.findOneBy({ id: businessId })
    return {
      hasKey: Boolean(row?.apiKeyEnc),
      lastSyncedAt: row?.lastSyncedAt ?? null,
      syncError: row?.syncError ?? null,
    }
  }

  /** A key that no longer decrypts is reported on its business and skipped, not thrown */
  async #toTarget(row: MpBusiness): Promise<SignetSyncTarget | null> {
    try {
      return {
        businessId: row.id,
        apiKey: this.cipher.decrypt(row.apiKeyEnc!),
        cursor: row.syncCursor,
      }
    } catch {
      await this.finishSync(row.id, 'The stored Signet API key cannot be read; connect again')
      return null
    }
  }
}
