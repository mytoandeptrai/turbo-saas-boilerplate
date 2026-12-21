import { ApiProperty } from '@nestjs/swagger'

import {
  ListResponseDto,
  OffsetListResponseDto,
} from '@/shared-kernel/infrastructure/dtos/list-response.dto'

const AMOUNT = { description: 'USDC amount in base units (6 decimals)', example: '50000' }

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
  @ApiProperty({ type: String, isArray: true }) tags: string[]
  @ApiProperty({ enum: ['GET'] }) httpMethod: string
  @ApiProperty({ description: 'Takes one path value after the product id' }) dynamic: boolean
  @ApiProperty({ type: String, isArray: true }) dynamicExamples: string[]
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
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Header that carries the upstream credential; the credential is never returned',
  })
  authHeader: string | null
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

export class CsvIssueDto {
  @ApiProperty({ description: 'Line number in the uploaded file' }) row: number
  @ApiProperty() message: string
}

export class CsvImportResultDto {
  @ApiProperty() created: number
  @ApiProperty({ type: String, isArray: true }) slugs: string[]
  @ApiProperty({ type: () => CsvIssueDto, isArray: true }) issues: CsvIssueDto[]
}

export class SheetUploadResultDto {
  @ApiProperty({ description: 'Rows accepted; they are now the whole catalog of the business' })
  accepted: number
  @ApiProperty({ description: 'False when no row was valid and the catalog was left untouched' })
  replaced: boolean
  @ApiProperty({ type: String, isArray: true }) productIds: string[]
  @ApiProperty({ type: () => CsvIssueDto, isArray: true }) errors: CsvIssueDto[]
}

export class DiscoveryProductDto {
  @ApiProperty() product_id: string
  @ApiProperty() name: string
  @ApiProperty() description: string
  @ApiProperty() category: string
  @ApiProperty({ type: String, isArray: true }) tags: string[]
  @ApiProperty({ description: 'USDC, decimal', example: '0.05' }) price: string
  @ApiProperty(AMOUNT) price_base_units: string
  @ApiProperty({ enum: ['USDC'] }) token: string
  @ApiProperty({ enum: ['base'] }) network: string
  @ApiProperty({ enum: ['GET'] }) http_method: string
  @ApiProperty({ description: 'URL to call; a dynamic product ends with /{value}' })
  endpoint: string
  @ApiProperty() business_name: string
  @ApiProperty() dynamic: boolean
  @ApiProperty({ type: String, isArray: true }) dynamic_examples: string[]
}

export class DiscoveryDto {
  @ApiProperty() count: number
  @ApiProperty({ type: () => DiscoveryProductDto, isArray: true }) products: DiscoveryProductDto[]
}
