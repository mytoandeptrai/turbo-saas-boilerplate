import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

import type {
  CreditAccountWithLedger,
  CreditMovement,
  CreditRepository,
} from '@/modules/credit/application/ports/credit.repository.port'
import type { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma'

@Injectable()
export class CreditRepositoryImpl implements CreditRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterPrisma>) {}

  listAccounts(payer: string): Promise<CreditAccountWithLedger[]> {
    return this.txHost.tx.mpCreditAccount.findMany({
      where: { payer },
      include: { ledger: { orderBy: { createdAt: 'desc' }, take: 20 } },
      orderBy: { updatedAt: 'desc' },
    })
  }

  async getBalance(businessId: string, payer: string): Promise<number> {
    const account = await this.txHost.tx.mpCreditAccount.findUnique({
      where: { businessId_payer: { businessId, payer } },
    })
    return account?.balance ?? 0
  }

  async deposit({ businessId, payer, credits, reference }: CreditMovement): Promise<void> {
    const account = await this.txHost.tx.mpCreditAccount.upsert({
      where: { businessId_payer: { businessId, payer } },
      create: { businessId, payer, balance: credits },
      update: { balance: { increment: credits } },
    })
    await this.txHost.tx.mpCreditLedger.create({
      data: { accountId: account.id, kind: 'deposit', amount: credits, reference },
    })
  }

  async withdraw({ businessId, payer, credits, reference }: CreditMovement): Promise<boolean> {
    // Guarded decrement: concurrent calls cannot overdraw the balance
    const { count } = await this.txHost.tx.mpCreditAccount.updateMany({
      where: { businessId, payer, balance: { gte: credits } },
      data: { balance: { decrement: credits } },
    })
    if (count === 0) return false
    const account = await this.txHost.tx.mpCreditAccount.findUniqueOrThrow({
      where: { businessId_payer: { businessId, payer } },
    })
    await this.txHost.tx.mpCreditLedger.create({
      data: { accountId: account.id, kind: 'settle', amount: -credits, reference },
    })
    return true
  }
}
