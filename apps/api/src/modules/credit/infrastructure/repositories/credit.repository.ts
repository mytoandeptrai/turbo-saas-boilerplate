import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { MpCreditAccount, MpCreditLedger } from '@workspace/database'

import type {
  CreditAccountWithLedger,
  CreditMovement,
  CreditRepository,
} from '@/modules/credit/application/ports/credit.repository.port'
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'

const LEDGER_PREVIEW = 20

@Injectable()
export class CreditRepositoryImpl implements CreditRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  get #accounts() {
    return this.txHost.tx.getRepository(MpCreditAccount)
  }

  get #ledger() {
    return this.txHost.tx.getRepository(MpCreditLedger)
  }


  async listAccounts(payer: string): Promise<CreditAccountWithLedger[]> {
    const accounts = await this.#accounts.find({ where: { payer }, order: { updatedAt: 'DESC' } })
    // Latest entries per account; a join cannot limit rows per parent
    const ledgers = await Promise.all(
      accounts.map((account) =>
        this.#ledger.find({
          where: { accountId: account.id },
          order: { createdAt: 'DESC' },
          take: LEDGER_PREVIEW,
        }),
      ),
    )
    return accounts.map((account, index) => ({
      id: account.id,
      businessId: account.businessId,
      payer: account.payer,
      balance: account.balance,
      updatedAt: account.updatedAt,
      ledger: (ledgers[index] ?? []).map((entry) => ({
        id: entry.id,
        accountId: entry.accountId,
        kind: entry.kind,
        amount: entry.amount,
        reference: entry.reference,
        createdAt: entry.createdAt,
      })),
    }))
  }

  async getBalance(businessId: string, payer: string): Promise<number> {
    const account = await this.#accounts.findOneBy({ businessId, payer })
    return account?.balance ?? 0
  }

  async deposit({ businessId, payer, credits, reference }: CreditMovement): Promise<void> {
    // Atomic open-or-increment on the (business, payer) unique key
    const rows = await this.txHost.tx.query<{ id: string }[]>(
      `INSERT INTO mp_credit_accounts (business_id, payer, balance)
       VALUES ($1, $2, $3)
       ON CONFLICT (business_id, payer)
       DO UPDATE SET balance = mp_credit_accounts.balance + EXCLUDED.balance, updated_at = now()
       RETURNING id`,
      [businessId, payer, credits],
    )
    const accountId = rows[0]!.id
    await this.#ledger.insert({ accountId, kind: 'deposit', amount: credits, reference })
  }

  async withdraw({ businessId, payer, credits, reference }: CreditMovement): Promise<boolean> {
    // Guarded decrement: concurrent calls cannot overdraw the balance
    const result = await this.#accounts
      .createQueryBuilder()
      .update()
      .set({ balance: () => 'balance - :credits' })
      .where('business_id = :businessId AND payer = :payer AND balance >= :credits', {
        businessId,
        payer,
        credits,
      })
      .execute()
    if ((result.affected ?? 0) === 0) return false
    const account = await this.#accounts.findOneByOrFail({ businessId, payer })
    await this.#ledger.insert({
      accountId: account.id,
      kind: 'settle',
      amount: -credits,
      reference,
    })
    return true
  }
}
