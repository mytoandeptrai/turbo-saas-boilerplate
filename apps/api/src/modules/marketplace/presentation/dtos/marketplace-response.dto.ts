import { ApiProperty } from '@nestjs/swagger'

import {
  ListResponseDto,
  OffsetListResponseDto,
} from '@/shared-kernel/infrastructure/dtos/list-response.dto'

const AMOUNT = { description: 'USDC amount in base units (6 decimals)', example: '50000' }

export class BusinessDto {
  @ApiProperty() id: string
  @ApiProperty() slug: string
  @ApiProperty() name: string
  @ApiProperty() description: string
  @ApiProperty() category: string
  @ApiProperty() isCompany: boolean
  @ApiProperty({ enum: ['pending', 'active', 'suspended'] }) status: string
  @ApiProperty() signetBusinessId: string
  @ApiProperty() merchantId: string
  @ApiProperty({ type: 'object', additionalProperties: { type: 'string' } })
  smartAccounts: Record<string, string>
  @ApiProperty() productCount: number
  @ApiProperty() createdAt: Date
}

export class BusinessListDto extends ListResponseDto<BusinessDto> {
  @ApiProperty({ type: () => BusinessDto, isArray: true })
  declare data: BusinessDto[]
}

export class ProductBusinessDto {
  @ApiProperty() id: string
  @ApiProperty() slug: string
  @ApiProperty() name: string
  @ApiProperty() signetBusinessId: string
  @ApiProperty() isCompany: boolean
}

export class ProductDto {
  @ApiProperty() id: string
  @ApiProperty() slug: string
  @ApiProperty({ enum: ['ecommerce', 'api', 'prepaid_package'] }) productType: string
  @ApiProperty() name: string
  @ApiProperty() description: string
  @ApiProperty() category: string
  @ApiProperty(AMOUNT) price: string
  @ApiProperty() currency: string
  @ApiProperty() network: string
  @ApiProperty() payTo: string
  @ApiProperty({ type: String, nullable: true, enum: ['A', 'B', 'C'] }) source: string | null
  @ApiProperty({ enum: ['active', 'hidden', 'draft'] }) status: string
  @ApiProperty({ type: Number, nullable: true }) stock: number | null
  @ApiProperty({ type: String, nullable: true }) imageUrl: string | null
  @ApiProperty({ type: Number, nullable: true }) credits: number | null
  @ApiProperty({ type: 'object', additionalProperties: true, nullable: true })
  sample: Record<string, unknown> | null
  @ApiProperty({ type: String, nullable: true }) endpoint: string | null
  @ApiProperty({ type: () => ProductBusinessDto }) business: ProductBusinessDto
  @ApiProperty() createdAt: Date
}

export class ProductListDto extends OffsetListResponseDto<ProductDto> {
  @ApiProperty({ type: () => ProductDto, isArray: true })
  declare data: ProductDto[]
}

export class ProductStatsDto {
  @ApiProperty({ description: 'Settled payments in the last 30 days' }) calls30d: number
  @ApiProperty(AMOUNT) volume30d: string
  @ApiProperty({ description: 'Distinct paying wallets in the last 30 days' }) buyers30d: number
  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Share of attempts that settled (0-1); null without any attempt',
  })
  successRate: number | null
  @ApiProperty({ type: Date, nullable: true }) lastCallAt: Date | null
  @ApiProperty({
    type: Number,
    isArray: true,
    description: 'Settled payments per day, oldest first',
  })
  daily: number[]
}

/** Public catalog entry: the product plus its observed activity */
export class CatalogProductDto extends ProductDto {
  @ApiProperty({ type: () => ProductStatsDto }) stats: ProductStatsDto
}

export class CatalogProductListDto extends OffsetListResponseDto<CatalogProductDto> {
  @ApiProperty({ type: () => CatalogProductDto, isArray: true })
  declare data: CatalogProductDto[]
}

export class MarketStatsDto {
  @ApiProperty({ description: 'Settled payments in the last 30 days' }) transactions30d: number
  @ApiProperty(AMOUNT) volume30d: string
  @ApiProperty() buyers30d: number
  @ApiProperty({ description: 'Active merchants' }) sellers: number
  @ApiProperty({ description: 'Active data APIs' }) apis: number
  @ApiProperty({ description: 'Active products of any type' }) products: number
}

export class ActivityDto {
  @ApiProperty() id: string
  @ApiProperty({ enum: ['api_call', 'credit_call'] }) kind: string
  @ApiProperty() productSlug: string
  @ApiProperty() productName: string
  @ApiProperty() payer: string
  @ApiProperty(AMOUNT) amount: string
  @ApiProperty() creditsUsed: number
  @ApiProperty() cacheHit: boolean
  @ApiProperty({ type: String, nullable: true }) txHash: string | null
  @ApiProperty() createdAt: Date
}

export class ActivityListDto extends ListResponseDto<ActivityDto> {
  @ApiProperty({ type: () => ActivityDto, isArray: true })
  declare data: ActivityDto[]
}

export class ApiSourceDto {
  @ApiProperty() upstreamUrl: string
  @ApiProperty({ type: String, nullable: true }) providerName: string | null
  @ApiProperty({ type: Number, nullable: true }) shareBps: number | null
  @ApiProperty(AMOUNT) unitCost: string
  @ApiProperty() cacheTtl: number
}

export class ManagedProductDto extends ProductDto {
  @ApiProperty({ type: () => ApiSourceDto, nullable: true }) apiSource: ApiSourceDto | null
}

export class ManagedProductListDto extends OffsetListResponseDto<ManagedProductDto> {
  @ApiProperty({ type: () => ManagedProductDto, isArray: true })
  declare data: ManagedProductDto[]
}

export class CategoryDto {
  @ApiProperty() category: string
  @ApiProperty() count: number
}

export class CategoryListDto extends ListResponseDto<CategoryDto> {
  @ApiProperty({ type: () => CategoryDto, isArray: true })
  declare data: CategoryDto[]
}

export class OrderLineDto {
  @ApiProperty() productId: string
  @ApiProperty() slug: string
  @ApiProperty() name: string
  @ApiProperty() quantity: number
  @ApiProperty(AMOUNT) unitPrice: string
}

export class OrderDto {
  @ApiProperty() id: string
  @ApiProperty() orderNo: string
  @ApiProperty() businessId: string
  @ApiProperty() businessName: string
  @ApiProperty() payer: string
  @ApiProperty() customerName: string
  @ApiProperty() customerEmail: string
  @ApiProperty() shippingAddress: string
  @ApiProperty({
    enum: ['init', 'payment_pending', 'paid_tobeshipped', 'shipped', 'completed', 'cancelled'],
  })
  status: string
  @ApiProperty({ type: () => OrderLineDto, isArray: true }) items: OrderLineDto[]
  @ApiProperty(AMOUNT) total: string
  @ApiProperty({ type: String, nullable: true }) txHash: string | null
  @ApiProperty() createdAt: Date
  @ApiProperty() updatedAt: Date
}

export class OrderListDto extends ListResponseDto<OrderDto> {
  @ApiProperty({ type: () => OrderDto, isArray: true })
  declare data: OrderDto[]
}

export class CostLineDto {
  @ApiProperty({ enum: ['production', 'acquisition', 'provider_share'] }) kind: string
  @ApiProperty(AMOUNT) amount: string
}

export class TransactionDto {
  @ApiProperty() id: string
  @ApiProperty() bizTxId: string
  @ApiProperty({ enum: ['api_call', 'credit_call', 'credit_topup', 'order'] }) kind: string
  @ApiProperty({ type: String, nullable: true }) source: string | null
  @ApiProperty() payer: string
  @ApiProperty() payTo: string
  @ApiProperty(AMOUNT) amount: string
  @ApiProperty() creditsUsed: number
  @ApiProperty(AMOUNT) revenue: string
  @ApiProperty(AMOUNT) signetFee: string
  @ApiProperty({ enum: ['settled', 'not_charged', 'failed'] }) status: string
  @ApiProperty() cacheHit: boolean
  @ApiProperty({ type: String, nullable: true }) txHash: string | null
  @ApiProperty({ type: String, nullable: true }) failureReason: string | null
  @ApiProperty() businessName: string
  @ApiProperty({ type: String, nullable: true }) productName: string | null
  @ApiProperty({ type: String, nullable: true }) productSlug: string | null
  @ApiProperty({ type: () => CostLineDto, isArray: true }) costs: CostLineDto[]
  @ApiProperty() createdAt: Date
}

export class TransactionListDto extends OffsetListResponseDto<TransactionDto> {
  @ApiProperty({ type: () => TransactionDto, isArray: true })
  declare data: TransactionDto[]
}

export class CreditLedgerEntryDto {
  @ApiProperty() id: string
  @ApiProperty({ enum: ['deposit', 'settle'] }) kind: string
  @ApiProperty() amount: number
  @ApiProperty() reference: string
  @ApiProperty() createdAt: Date
}

export class CreditAccountDto {
  @ApiProperty() id: string
  @ApiProperty() businessId: string
  @ApiProperty() businessName: string
  @ApiProperty() businessSlug: string
  @ApiProperty() balance: number
  @ApiProperty({ type: () => CreditLedgerEntryDto, isArray: true }) ledger: CreditLedgerEntryDto[]
}

export class CreditAccountListDto extends ListResponseDto<CreditAccountDto> {
  @ApiProperty({ type: () => CreditAccountDto, isArray: true })
  declare data: CreditAccountDto[]
}

export class TopUpResultDto {
  @ApiProperty() businessId: string
  @ApiProperty() creditsAdded: number
  @ApiProperty() balance: number
  @ApiProperty({ type: String, nullable: true }) txHash: string | null
}

export class MeDto {
  @ApiProperty() email: string
  @ApiProperty({ description: 'Sandbox wallet used as the payer address' }) wallet: string
  @ApiProperty() isAdmin: boolean
  @ApiProperty({ type: () => BusinessDto, isArray: true }) businesses: BusinessDto[]
}

export class ProviderDto {
  @ApiProperty() id: string
  @ApiProperty() name: string
  @ApiProperty() contractRef: string
  @ApiProperty({ description: 'Provider revenue share in basis points' }) shareBps: number
  @ApiProperty() payoutAddress: string
  @ApiProperty({ enum: ['active', 'suspended'] }) status: string
  @ApiProperty() createdAt: Date
}

export class ProviderListDto extends ListResponseDto<ProviderDto> {
  @ApiProperty({ type: () => ProviderDto, isArray: true })
  declare data: ProviderDto[]
}

export class DatasetDto {
  @ApiProperty() id: string
  @ApiProperty() providerId: string
  @ApiProperty() providerName: string
  @ApiProperty() name: string
  @ApiProperty(AMOUNT) acquisitionCost: string
  @ApiProperty() rights: string
  @ApiProperty({ enum: ['pending', 'approved', 'rejected'] }) rightsStatus: string
  @ApiProperty() storageRef: string
  @ApiProperty() createdAt: Date
}

export class DatasetListDto extends ListResponseDto<DatasetDto> {
  @ApiProperty({ type: () => DatasetDto, isArray: true })
  declare data: DatasetDto[]
}

export class PayoutDto {
  @ApiProperty() id: string
  @ApiProperty() providerId: string
  @ApiProperty() providerName: string
  @ApiProperty() periodStart: Date
  @ApiProperty() periodEnd: Date
  @ApiProperty(AMOUNT) amount: string
  @ApiProperty() entryCount: number
  @ApiProperty() txHash: string
  @ApiProperty() createdAt: Date
}

export class PayoutListDto extends ListResponseDto<PayoutDto> {
  @ApiProperty({ type: () => PayoutDto, isArray: true })
  declare data: PayoutDto[]
}

export class OutstandingShareDto {
  @ApiProperty() providerId: string
  @ApiProperty() providerName: string
  @ApiProperty() payoutAddress: string
  @ApiProperty(AMOUNT) amount: string
  @ApiProperty() entryCount: number
  @ApiProperty() periodStart: Date
  @ApiProperty() periodEnd: Date
}

export class OutstandingShareListDto extends ListResponseDto<OutstandingShareDto> {
  @ApiProperty({ type: () => OutstandingShareDto, isArray: true })
  declare data: OutstandingShareDto[]
}

export class SettingsDto {
  @ApiProperty({ description: 'Fee on other merchants, basis points' }) platformFeeBps: number
  @ApiProperty({ description: 'Signet fee, basis points' }) signetFeeBps: number
  @ApiProperty({ description: 'Default model C commission, basis points' }) commissionBps: number
}

export class ProfitSummaryDto {
  @ApiProperty(AMOUNT) gmv: string
  @ApiProperty(AMOUNT) revenue: string
  @ApiProperty(AMOUNT) cogs: string
  @ApiProperty(AMOUNT) providerShare: string
  @ApiProperty(AMOUNT) signetFees: string
  @ApiProperty(AMOUNT) netProfit: string
  @ApiProperty({ description: 'Net profit / revenue in basis points' }) marginBps: number
}

export class SourceReportDto extends ProfitSummaryDto {
  @ApiProperty({ enum: ['A', 'B', 'C'] }) source: string
  @ApiProperty() calls: number
}

export class BusinessReportDto {
  @ApiProperty() businessId: string
  @ApiProperty() name: string
  @ApiProperty() isCompany: boolean
  @ApiProperty() transactions: number
  @ApiProperty(AMOUNT) gmv: string
  @ApiProperty(AMOUNT) revenue: string
}

export class DailyReportDto {
  @ApiProperty({ example: '2026-01-31' }) date: string
  @ApiProperty(AMOUNT) gmv: string
  @ApiProperty(AMOUNT) revenue: string
  @ApiProperty(AMOUNT) netProfit: string
}

export class PlatformReportDto {
  @ApiProperty() days: number
  @ApiProperty({ type: () => ProfitSummaryDto }) summary: ProfitSummaryDto
  @ApiProperty() transactionCount: number
  @ApiProperty() notChargedCount: number
  @ApiProperty() cacheHitRateBps: number
  @ApiProperty({ type: () => SourceReportDto, isArray: true }) bySource: SourceReportDto[]
  @ApiProperty({ type: () => BusinessReportDto, isArray: true }) byBusiness: BusinessReportDto[]
  @ApiProperty({ type: () => DailyReportDto, isArray: true }) daily: DailyReportDto[]
}

export class SellerDailyDto {
  @ApiProperty({ example: '2026-01-31' }) date: string
  @ApiProperty(AMOUNT) gmv: string
  @ApiProperty() transactions: number
}

export class TopProductDto {
  @ApiProperty() slug: string
  @ApiProperty() name: string
  @ApiProperty() transactions: number
  @ApiProperty(AMOUNT) gmv: string
}

export class SellerSummaryDto {
  @ApiProperty() days: number
  @ApiProperty(AMOUNT) gmv: string
  @ApiProperty(AMOUNT) signetFees: string
  @ApiProperty(AMOUNT) platformFees: string
  @ApiProperty(AMOUNT) net: string
  @ApiProperty() transactionCount: number
  @ApiProperty() creditsUsed: number
  @ApiProperty({ type: () => SellerDailyDto, isArray: true }) daily: SellerDailyDto[]
  @ApiProperty({ type: () => TopProductDto, isArray: true }) topProducts: TopProductDto[]
}

export class CsvIssueDto {
  @ApiProperty({ description: 'Line number in the uploaded file' }) row: number
  @ApiProperty() message: string
}

export class CsvImportResultDto {
  @ApiProperty() created: number
  @ApiProperty({ type: String, isArray: true }) slugs: string[]
  @ApiProperty({ type: () => CsvIssueDto, isArray: true }) issues: CsvIssueDto[]
}

export class PaymentRequirementExtraDto {
  @ApiProperty() productId: string
  @ApiProperty() businessId: string
  @ApiProperty() decimals: number
}

export class PaymentRequirementDto {
  @ApiProperty({ enum: ['exact', 'credit'] }) scheme: string
  @ApiProperty() network: string
  @ApiProperty() maxAmountRequired: string
  @ApiProperty() asset: string
  @ApiProperty() payTo: string
  @ApiProperty() resource: string
  @ApiProperty() description: string
  @ApiProperty() mimeType: string
  @ApiProperty() maxTimeoutSeconds: number
  @ApiProperty({ type: () => PaymentRequirementExtraDto }) extra: PaymentRequirementExtraDto
}

export class PaymentRequiredDto {
  @ApiProperty() x402Version: number
  @ApiProperty() error: string
  @ApiProperty({ type: () => PaymentRequirementDto, isArray: true })
  accepts: PaymentRequirementDto[]
}

export class SignedPaymentDto {
  @ApiProperty() x402Version: number
  @ApiProperty({ enum: ['exact', 'credit'] }) scheme: string
  @ApiProperty() network: string
  @ApiProperty() from: string
  @ApiProperty() to: string
  @ApiProperty() value: string
  @ApiProperty() resource: string
  @ApiProperty() nonce: string
  @ApiProperty() validBefore: number
  @ApiProperty() signature: string
}

export class SignResultDto {
  @ApiProperty({ description: 'Base64 value for the X-PAYMENT header' }) header: string
  @ApiProperty({ type: () => SignedPaymentDto }) payment: SignedPaymentDto
}
