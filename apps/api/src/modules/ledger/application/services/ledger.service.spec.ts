import { describe, expect, it, vi } from 'vitest'

import { LedgerService } from '@/modules/ledger/application/services/ledger.service'
import { DuplicateTransactionError } from '@/shared-kernel/application/ports/ledger.port'

import type { FeatureFlags } from '@/app/features/feature-flags.service'
import type { SettingsRepository } from '@/modules/ledger/application/ports/settings.repository.port'
import type {
  NewTransaction,
  TransactionRepository,
} from '@/modules/ledger/application/ports/transaction.repository.port'
import type { FacilitatorPort } from '@/shared-kernel/application/ports/facilitator.port'
import type { SettledSale } from '@/shared-kernel/application/ports/ledger.port'
import type { MerchantPort } from '@/shared-kernel/application/ports/merchant.port'

const sale: SettledSale = {
  bizTxId: 'x402-n1',
  idempotencyKey: 'k1',
  businessId: 'b1',
  productId: 'p1',
  orderId: null,
  kind: 'api_call',
  source: 'C',
  soldByOperator: true,
  payer: '0xagent',
  payTo: '0xmerchant',
  price: 20_000n,
  creditsUsed: 0,
  cacheHit: false,
  txHash: '0xhash',
  sourcing: { unitCost: 0n, providerId: 'prov1', providerShareBps: 9000 },
}

function setup() {
  const recorded: NewTransaction[] = []
  const transactions = {
    record: vi.fn((transaction: NewTransaction) => {
      recorded.push(transaction)
      return Promise.resolve(transaction)
    }),
  }
  const settings = {
    get: vi.fn().mockResolvedValue({ platformFeeBps: 200, signetFeeBps: 50, commissionBps: 1000 }),
  }
  const service = new LedgerService(
    transactions as unknown as TransactionRepository,
    settings as unknown as SettingsRepository,
    { findById: vi.fn().mockResolvedValue({ merchantId: 'm1' }) } as unknown as MerchantPort,
    {} as FacilitatorPort,
    { isEnabled: () => true } as unknown as FeatureFlags,
  )
  return { service, transactions, recorded }
}

describe('ledgerService', () => {
  it('books the model C split of a cash sale', async () => {
    const { service, recorded } = setup()
    await service.recordSale(sale)
    expect(recorded[0]).toMatchObject({
      status: 'settled',
      amount: 20_000n,
      revenue: 2000n,
      signetFee: 100n,
      costs: [{ kind: 'provider_share', amount: 18_000n, providerId: 'prov1' }],
    })
  })

  it('books a credit call without moving money', async () => {
    const { service, recorded } = setup()
    await service.recordSale({ ...sale, kind: 'credit_call', creditsUsed: 2, txHash: null })
    expect(recorded[0]).toMatchObject({
      amount: 0n,
      creditsUsed: 2,
      revenue: -18_000n,
      signetFee: 0n,
      txHash: null,
    })
  })

  it('records an unpaid attempt with no money and ignores a repeat', async () => {
    const { service, transactions, recorded } = setup()
    const attempt = {
      bizTxId: 'x402-n1:not_charged',
      idempotencyKey: 'k1:not_charged:n1',
      businessId: 'b1',
      productId: 'p1',
      kind: 'api_call' as const,
      source: 'C',
      payer: '0xagent',
      payTo: '0xmerchant',
      status: 'not_charged' as const,
      failureReason: 'upstream',
    }
    await service.recordAttempt(attempt)
    expect(recorded[0]).toMatchObject({ status: 'not_charged', amount: 0n, costs: [] })

    transactions.record.mockRejectedValueOnce(new DuplicateTransactionError())
    await expect(service.recordAttempt(attempt)).resolves.toBeUndefined()
  })
})
