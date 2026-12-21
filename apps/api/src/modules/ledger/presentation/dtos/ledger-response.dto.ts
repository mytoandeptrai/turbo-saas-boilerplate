import { ApiProperty } from '@nestjs/swagger'

import {
  ListResponseDto,
  OffsetListResponseDto,
} from '@/shared-kernel/infrastructure/dtos/list-response.dto'

const AMOUNT = { description: 'USDC amount in base units (6 decimals)', example: '50000' }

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
  @ApiProperty({
    type: String,
    nullable: true,
    enum: ['pending', 'matched', 'missing_onchain'],
    description: 'Null when nothing was settled on chain',
  })
  reconcileStatus: string | null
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

export class PayoutPageDto extends OffsetListResponseDto<PayoutDto> {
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

export class SaRevenueDto {
  @ApiProperty() payTo: string
  @ApiProperty(AMOUNT) revenue: string
  @ApiProperty() settled: number
}

export class BusinessRevenueDto {
  @ApiProperty() businessId: string
  @ApiProperty({ enum: ['USDC'] }) currency: string
  @ApiProperty({ ...AMOUNT, description: 'Sum of settled payments, in base units' })
  revenue: string
  @ApiProperty({ description: 'Number of settled payments' }) settled: number
  @ApiProperty({
    type: () => SaRevenueDto,
    isArray: true,
    description: 'Split by receiving wallet',
  })
  bySa: SaRevenueDto[]
}

export class SaSyncStatusDto {
  @ApiProperty() businessId: string
  @ApiProperty({ description: 'False when the business never had a Signet key' }) hasKey: boolean
  @ApiProperty({ description: 'A "Sync now" is queued or running' }) syncing: boolean
  @ApiProperty({ type: Date, nullable: true }) lastSyncedAt: Date | null
  @ApiProperty({ type: String, nullable: true, description: 'Why the latest sync failed' })
  syncError: string | null
}

export class UnknownIncomingDto {
  @ApiProperty() id: string
  @ApiProperty({ enum: ['unknown_incoming'] }) status: string
  @ApiProperty() saAddress: string
  @ApiProperty() txHash: string
  @ApiProperty() logIndex: number
  @ApiProperty() from: string
  @ApiProperty(AMOUNT) amount: string
  @ApiProperty({ enum: ['USDC'] }) asset: string
  @ApiProperty() blockNumber: string
  @ApiProperty() blockTimestamp: Date
}

export class UnknownIncomingListDto extends OffsetListResponseDto<UnknownIncomingDto> {
  @ApiProperty({ type: () => UnknownIncomingDto, isArray: true })
  declare data: UnknownIncomingDto[]
  @ApiProperty({ ...AMOUNT, description: 'Sum of every unknown incoming transfer, in base units' })
  amount: string
}
