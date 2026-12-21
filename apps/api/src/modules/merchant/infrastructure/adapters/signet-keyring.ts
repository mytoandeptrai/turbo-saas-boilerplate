import { TransactionHost } from '@nestjs-cls/transactional'
import { Inject, Injectable } from '@nestjs/common'
import { MpBusiness } from '@workspace/database'
import { IsNull, LessThanOrEqual, Not } from 'typeorm'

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
    return this.#toTargets(rows)
  }

  async listRequestedTargets(): Promise<SignetSyncTarget[]> {
    const rows = await this.#businesses.find({
      where: { apiKeyEnc: Not(IsNull()), syncRequestedAt: Not(IsNull()) },
      order: { syncRequestedAt: 'ASC', id: 'ASC' },
    })
    return this.#toTargets(rows)
  }

  async requestSync(businessId: string, renew: boolean): Promise<boolean> {
    const business = await this.#businesses.findOneBy({ id: businessId, apiKeyEnc: Not(IsNull()) })
    if (!business) return false
    await this.#businesses.update(
      renew ? { id: businessId } : { id: businessId, syncRequestedAt: IsNull() },
      { syncRequestedAt: new Date() },
    )
    return true
  }

  async saveCursor(businessId: string, cursor: string): Promise<void> {
    await this.#businesses.update({ id: businessId }, { syncCursor: cursor })
  }

  async finishSync(businessId: string, error: string | null, startedAt: Date): Promise<void> {
    await this.#businesses.update(
      { id: businessId },
      { lastSyncedAt: new Date(), syncError: error },
    )
    await this.#businesses.update(
      { id: businessId, syncRequestedAt: LessThanOrEqual(startedAt) },
      { syncRequestedAt: null },
    )
  }

  async syncStateOf(businessId: string): Promise<SignetSyncState> {
    const row = await this.#businesses.findOneBy({ id: businessId })
    return {
      hasKey: Boolean(row?.apiKeyEnc),
      syncing: Boolean(row?.apiKeyEnc && row.syncRequestedAt),
      lastSyncedAt: row?.lastSyncedAt ?? null,
      syncError: row?.syncError ?? null,
    }
  }

  async #toTargets(rows: MpBusiness[]): Promise<SignetSyncTarget[]> {
    const targets: SignetSyncTarget[] = []
    for (const row of rows) {
      const target = await this.#toTarget(row)
      if (target) targets.push(target)
    }
    return targets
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
      await this.finishSync(
        row.id,
        'The stored Signet API key cannot be read; connect again',
        new Date(),
      )
      return null
    }
  }
}
