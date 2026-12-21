import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { MpMerchant, MpMerchantMember } from '@workspace/database'

import type {
  MerchantAccount,
  MerchantAccountRepository,
} from '@/modules/merchant/application/ports/merchant-account.repository.port'
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'

const toAccount = ({ id, name, signetMerchantId }: MpMerchant): MerchantAccount => ({
  id,
  name,
  signetMerchantId,
})

@Injectable()
export class MerchantAccountRepositoryImpl implements MerchantAccountRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  get #merchants() {
    return this.txHost.tx.getRepository(MpMerchant)
  }

  get #members() {
    return this.txHost.tx.getRepository(MpMerchantMember)
  }

  async findByUserId(userId: string): Promise<MerchantAccount | null> {
    const member = await this.#members.findOneBy({ userId })
    if (!member) return null
    const row = await this.#merchants.findOneBy({ id: member.merchantId })
    return row ? toAccount(row) : null
  }

  async findByUserIdForUpdate(userId: string): Promise<MerchantAccount | null> {
    const member = await this.#members.findOneBy({ userId })
    if (!member) return null
    const row = await this.#merchants.findOne({
      where: { id: member.merchantId },
      lock: { mode: 'pessimistic_write' },
    })
    return row ? toAccount(row) : null
  }

  async findBySignetMerchantId(signetMerchantId: string): Promise<MerchantAccount | null> {
    const row = await this.#merchants.findOneBy({ signetMerchantId })
    return row ? toAccount(row) : null
  }

  async createFor(userId: string, name: string): Promise<MerchantAccount> {
    return this.txHost.withTransaction(async () => {
      const row = await this.#merchants.save(this.#merchants.create({ name }))
      await this.#members.insert({ userId, merchantId: row.id })
      return toAccount(row)
    })
  }

  async bindSignetMerchant(id: string, signetMerchantId: string): Promise<void> {
    await this.#merchants.update({ id }, { signetMerchantId })
  }
}
