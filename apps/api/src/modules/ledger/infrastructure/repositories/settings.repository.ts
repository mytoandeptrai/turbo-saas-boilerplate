import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

import type { SettingsRepository } from '@/modules/ledger/application/ports/settings.repository.port'
import type { FeeSettings } from '@/modules/ledger/domain/accounting'
import type { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma'

const SETTINGS_ID = 'default'

@Injectable()
export class SettingsRepositoryImpl implements SettingsRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterPrisma>) {}

  get(): Promise<FeeSettings> {
    return this.update({})
  }

  async update(patch: Partial<FeeSettings>): Promise<FeeSettings> {
    const row = await this.txHost.tx.mpSettings.upsert({
      where: { id: SETTINGS_ID },
      create: { id: SETTINGS_ID, ...patch },
      update: patch,
    })
    return {
      platformFeeBps: row.platformFeeBps,
      signetFeeBps: row.signetFeeBps,
      commissionBps: row.commissionBps,
    }
  }
}
