import type {
  BusinessWithCount,
  CreditAccountWithDetails,
  DatasetWithProvider,
  OrderItem,
  PayoutWithProvider,
  ProductWithRelations,
  TransactionWithRelations,
} from '@/modules/marketplace/application/ports/marketplace.repository.port'
import type { MpBusiness, MpOrder, MpProvider, MpSettings } from '@workspace/database'

export const GATEWAY_PATH = '/api/marketplace/gateway'

export function toBusinessView(business: MpBusiness | BusinessWithCount) {
  return {
    id: business.id,
    slug: business.slug,
    name: business.name,
    description: business.description,
    category: business.category,
    isCompany: business.isCompany,
    status: business.status,
    signetBusinessId: business.signetBusinessId,
    merchantId: business.merchantId,
    smartAccounts: business.smartAccounts as Record<string, string>,
    productCount: 'productCount' in business ? business.productCount : 0,
    createdAt: business.createdAt,
  }
}

/** Public shape: never includes the upstream configuration */
export function toProductView(product: ProductWithRelations) {
  return {
    id: product.id,
    slug: product.slug,
    productType: product.productType,
    name: product.name,
    description: product.description,
    category: product.category,
    price: product.price.toString(),
    currency: product.currency,
    network: product.network,
    payTo: product.payTo,
    source: product.source,
    status: product.status,
    stock: product.stock,
    imageUrl: product.imageUrl,
    credits: product.credits,
    sample: (product.sample ?? null) as Record<string, unknown> | null,
    endpoint: product.productType === 'api' ? `${GATEWAY_PATH}/${product.slug}` : null,
    business: {
      id: product.business.id,
      slug: product.business.slug,
      name: product.business.name,
      signetBusinessId: product.business.signetBusinessId,
      isCompany: product.business.isCompany,
    },
    createdAt: product.createdAt,
  }
}

/** Owner/admin shape: adds the secret upstream configuration */
export function toManagedProductView(product: ProductWithRelations) {
  const source = product.apiSource
  return {
    ...toProductView(product),
    apiSource: source
      ? {
          upstreamUrl: source.upstreamUrl,
          providerName: source.provider?.name ?? null,
          shareBps: source.shareBps ?? source.provider?.shareBps ?? null,
          unitCost: source.unitCost.toString(),
          cacheTtl: source.cacheTtl,
        }
      : null,
  }
}

export function toOrderView(order: MpOrder & { business: MpBusiness }) {
  return {
    id: order.id,
    orderNo: order.orderNo,
    businessId: order.businessId,
    businessName: order.business.name,
    payer: order.payer,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    shippingAddress: order.shippingAddress,
    status: order.status,
    items: order.items as unknown as OrderItem[],
    total: order.total.toString(),
    txHash: order.txHash,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  }
}

export function toTransactionView(transaction: TransactionWithRelations) {
  return {
    id: transaction.id,
    bizTxId: transaction.bizTxId,
    kind: transaction.kind,
    source: transaction.source,
    payer: transaction.payer,
    payTo: transaction.payTo,
    amount: transaction.amount.toString(),
    creditsUsed: transaction.creditsUsed,
    revenue: transaction.revenue.toString(),
    signetFee: transaction.signetFee.toString(),
    status: transaction.status,
    cacheHit: transaction.cacheHit,
    txHash: transaction.txHash,
    failureReason: transaction.failureReason,
    businessName: transaction.business.name,
    productName: transaction.product?.name ?? null,
    productSlug: transaction.product?.slug ?? null,
    costs: transaction.costEntries.map((entry) => ({
      kind: entry.kind,
      amount: entry.amount.toString(),
    })),
    createdAt: transaction.createdAt,
  }
}

export function toCreditAccountView(account: CreditAccountWithDetails) {
  return {
    id: account.id,
    businessId: account.businessId,
    businessName: account.business.name,
    businessSlug: account.business.slug,
    balance: account.balance,
    ledger: account.ledger.map((entry) => ({
      id: entry.id,
      kind: entry.kind,
      amount: entry.amount,
      reference: entry.reference,
      createdAt: entry.createdAt,
    })),
  }
}

export function toProviderView(provider: MpProvider) {
  return {
    id: provider.id,
    name: provider.name,
    contractRef: provider.contractRef,
    shareBps: provider.shareBps,
    payoutAddress: provider.payoutAddress,
    status: provider.status,
    createdAt: provider.createdAt,
  }
}

export function toDatasetView(dataset: DatasetWithProvider) {
  return {
    id: dataset.id,
    providerId: dataset.providerId,
    providerName: dataset.provider.name,
    name: dataset.name,
    acquisitionCost: dataset.acquisitionCost.toString(),
    rights: dataset.rights,
    rightsStatus: dataset.rightsStatus,
    storageRef: dataset.storageRef,
    createdAt: dataset.createdAt,
  }
}

export function toPayoutView(payout: PayoutWithProvider) {
  return {
    id: payout.id,
    providerId: payout.providerId,
    providerName: payout.provider.name,
    periodStart: payout.periodStart,
    periodEnd: payout.periodEnd,
    amount: payout.amount.toString(),
    entryCount: payout.entryCount,
    txHash: payout.txHash,
    createdAt: payout.createdAt,
  }
}

export function toSettingsView(settings: MpSettings) {
  return {
    platformFeeBps: settings.platformFeeBps,
    signetFeeBps: settings.signetFeeBps,
    commissionBps: settings.commissionBps,
  }
}
