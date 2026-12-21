import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { MpSettings } from '@workspace/database'

import type { SettingsRepository } from '@/modules/ledger/application/ports/settings.repository.port'
import type { FeeSettings } from '@/modules/ledger/domain/accounting'
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'

const SETTINGS_ID = 'default'

@Injectable()
export class SettingsRepositoryImpl implements SettingsRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  get(): Promise<FeeSettings> {
    return this.update({})
  }

  async update(patch: Partial<FeeSettings>): Promise<FeeSettings> {
    const settings = this.txHost.tx.getRepository(MpSettings)
    // Create the single row on first use; the column defaults supply the initial fees
    await settings
      .createQueryBuilder()
      .insert()
      .values({ id: SETTINGS_ID, ...patch })
      .orIgnore()
      .execute()
    if (Object.keys(patch).length > 0) await settings.update({ id: SETTINGS_ID }, patch)
    const row = await settings.findOneByOrFail({ id: SETTINGS_ID })
    return {
      platformFeeBps: row.platformFeeBps,
      signetFeeBps: row.signetFeeBps,
      commissionBps: row.commissionBps,
    }
  }
}
