import { bps } from '@/shared-kernel/domain/value-objects/usdc'

export type DataSource = 'A' | 'B' | 'C'
export type CostKind = 'production' | 'acquisition' | 'provider_share'

export interface FeeSettings {
  /** Fee on other merchants' sales */
  platformFeeBps: number
  signetFeeBps: number
  /** Default commission kept on brokered (model C) sales */
  commissionBps: number
}

export interface SaleInput {
  /** Amount paid by the agent, in base units */
  amount: bigint
  /** Sold by the company-owned merchant (data models A/B/C) */
  isCompany: boolean
  source: DataSource | null
  /** Cost per call: production (A) or allocated acquisition (B) */
  unitCost: bigint
  /** Provider share for model C; falls back to 100% - commission */
  providerShareBps: number | null
  /** A cache hit serves stored data: no production cost is incurred again */
  cacheHit: boolean
}

export interface CostLine {
  kind: CostKind
  amount: bigint
}

export interface SaleAccounting {
  /** Revenue recognised by the marketplace operator */
  revenue: bigint
  signetFee: bigint
  costs: CostLine[]
}

/**
 * Split one settled sale into recognised revenue, Signet fee and cost lines.
 *
 * - Model A / B and the company's own goods: 100% of the sale is revenue.
 * - Model C: only the commission is revenue; the provider share is a payable.
 * - Other merchants: only the platform fee is revenue.
 */
export function accountSale(input: SaleInput, fees: FeeSettings): SaleAccounting {
  const signetFee = bps(input.amount, fees.signetFeeBps)

  if (!input.isCompany) {
    return { revenue: bps(input.amount, fees.platformFeeBps), signetFee, costs: [] }
  }

  if (input.source === 'C') {
    const shareBps = input.providerShareBps ?? 10_000 - fees.commissionBps
    const providerShare = bps(input.amount, shareBps)
    return {
      revenue: input.amount - providerShare,
      signetFee,
      costs: providerShare > 0n ? [{ kind: 'provider_share', amount: providerShare }] : [],
    }
  }

  const costs: CostLine[] = []
  if (input.unitCost > 0n) {
    if (input.source === 'B') costs.push({ kind: 'acquisition', amount: input.unitCost })
    if (input.source === 'A' && !input.cacheHit) {
      costs.push({ kind: 'production', amount: input.unitCost })
    }
  }
  return { revenue: input.amount, signetFee, costs }
}

/**
 * A call paid with prepaid credits moves no money: the cash (and revenue) was
 * recognised at top-up. The call still incurs costs, and for model C the
 * provider share is reclassified out of revenue as a negative adjustment.
 */
export function accountCreditCall(
  input: Omit<SaleInput, 'amount'> & { listPrice: bigint },
  fees: FeeSettings,
): SaleAccounting {
  if (!input.isCompany) return { revenue: 0n, signetFee: 0n, costs: [] }
  const sale = accountSale({ ...input, amount: input.listPrice }, fees)
  return { revenue: sale.revenue - input.listPrice, signetFee: 0n, costs: sale.costs }
}

export interface LedgerRow {
  amount: bigint
  revenue: bigint
  signetFee: bigint
  isCompany: boolean
  costs: CostLine[]
}

export interface ProfitSummary {
  gmv: bigint
  revenue: bigint
  /** Production + acquisition costs */
  cogs: bigint
  /** Model C payables; already excluded from revenue */
  providerShare: bigint
  /** Signet fees borne by the operator (company-merchant sales only) */
  signetFees: bigint
  netProfit: bigint
  /** Net profit / revenue, in basis points */
  marginBps: number
}

/** Net Gross Profit = Revenue - Signet Fees - Acquisition Cost / Provider Share */
export function summarize(rows: LedgerRow[]): ProfitSummary {
  let gmv = 0n
  let revenue = 0n
  let cogs = 0n
  let providerShare = 0n
  let signetFees = 0n

  for (const row of rows) {
    gmv += row.amount
    revenue += row.revenue
    if (row.isCompany) signetFees += row.signetFee
    for (const cost of row.costs) {
      if (cost.kind === 'provider_share') providerShare += cost.amount
      else cogs += cost.amount
    }
  }

  const netProfit = revenue - signetFees - cogs
  const marginBps = revenue > 0n ? Number((netProfit * 10_000n) / revenue) : 0
  return { gmv, revenue, cogs, providerShare, signetFees, netProfit, marginBps }
}
