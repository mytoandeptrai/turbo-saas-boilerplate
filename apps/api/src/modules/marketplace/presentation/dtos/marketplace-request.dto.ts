import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsObject,
  IsOptional,
  ValidateNested,
} from 'class-validator'

import {
  IsEmailField,
  IsInField,
  IsIntField,
  IsNotEmptyField,
  IsStringField,
  MatchesField,
  MaxField,
  MaxLengthField,
  MinField,
} from '@/shared-kernel/infrastructure/decorators/validators'
import { OffsetPaginationDto } from '@/shared-kernel/infrastructure/dtos/offset-pagination.dto'

import type { ProductSort } from '@/modules/marketplace/application/ports/marketplace.repository.port'

const USDC = /^\d+(\.\d{1,6})?$/
const SLUG = /^[a-z0-9][a-z0-9-]{1,62}$/
const ADDRESS = /^0x[0-9a-fA-F]{40}$/
const PRODUCT_TYPES = ['ecommerce', 'api', 'prepaid_package']
const PRODUCT_SORTS = ['newest', 'popular', 'price_asc', 'price_desc']

export class CatalogQueryDto extends OffsetPaginationDto {
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(100) q?: string

  @ApiPropertyOptional({ enum: PRODUCT_TYPES })
  @IsOptional()
  @IsInField(PRODUCT_TYPES)
  productType?: string

  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(60) category?: string

  @ApiPropertyOptional({ enum: ['A', 'B', 'C'] })
  @IsOptional()
  @IsInField(['A', 'B', 'C'])
  source?: string

  @ApiPropertyOptional({ description: 'Business slug' })
  @IsOptional()
  @IsStringField()
  @MaxLengthField(80)
  business?: string

  @ApiPropertyOptional({ enum: PRODUCT_SORTS, default: 'newest' })
  @IsOptional()
  @IsInField(PRODUCT_SORTS)
  sort?: ProductSort
}

export class ActivityQueryDto {
  @ApiPropertyOptional({ description: 'Product id (slug) to narrow the feed to' })
  @IsOptional()
  @IsStringField()
  @MaxLengthField(80)
  product?: string

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsIntField()
  @MinField(1)
  @MaxField(50)
  limit?: number
}

export class ManagedProductQueryDto extends OffsetPaginationDto {
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(100) q?: string

  @ApiPropertyOptional({ enum: PRODUCT_TYPES })
  @IsOptional()
  @IsInField(PRODUCT_TYPES)
  productType?: string
}

export class BusinessQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(100) q?: string
}

export class AdminBusinessQueryDto {
  @ApiPropertyOptional({ enum: ['pending', 'active', 'suspended'] })
  @IsOptional()
  @IsInField(['pending', 'active', 'suspended'])
  status?: string
}

export class TransactionQueryDto extends OffsetPaginationDto {
  @ApiPropertyOptional({ enum: ['settled', 'not_charged', 'failed'] })
  @IsOptional()
  @IsInField(['settled', 'not_charged', 'failed'])
  status?: string

  @ApiPropertyOptional({ enum: ['api_call', 'credit_call', 'credit_topup', 'order'] })
  @IsOptional()
  @IsInField(['api_call', 'credit_call', 'credit_topup', 'order'])
  kind?: string
}

export class ReportQueryDto {
  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @Type(() => Number)
  @IsIntField()
  @MinField(1)
  @MaxField(90)
  days?: number = 30
}

export class RegisterBusinessDto {
  @ApiProperty({ example: 'Saigon Coffee Roasters' })
  @IsStringField()
  @IsNotEmptyField()
  @MaxLengthField(80)
  name: string

  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(500) description?: string
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(60) category?: string
}

export class UpdateBusinessDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsStringField()
  @IsNotEmptyField()
  @MaxLengthField(80)
  name?: string

  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(500) description?: string
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(60) category?: string
}

export class AddSmartAccountDto {
  @ApiProperty({ enum: ['base-sepolia', 'base'] })
  @IsInField(['base-sepolia', 'base'])
  network: string
}

export class CreateProductDto {
  @ApiProperty({ example: 'whale-top', description: 'Public product id (slug)' })
  @MatchesField(SLUG)
  slug: string

  @ApiProperty({ enum: PRODUCT_TYPES }) @IsInField(PRODUCT_TYPES) productType: string

  @ApiProperty() @IsStringField() @IsNotEmptyField() @MaxLengthField(120) name: string

  @ApiProperty({ example: '0.05', description: 'Decimal USDC amount' })
  @MatchesField(USDC)
  price: string

  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(2000) description?: string
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(60) category?: string
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(500) imageUrl?: string

  @ApiPropertyOptional({ description: 'ecommerce: units in stock' })
  @IsOptional()
  @IsIntField()
  @MinField(0)
  @MaxField(1_000_000)
  stock?: number

  @ApiPropertyOptional({ description: 'prepaid_package: credits granted; api: credits per call' })
  @IsOptional()
  @IsIntField()
  @MinField(1)
  @MaxField(10_000_000)
  credits?: number

  @ApiPropertyOptional({ enum: ['A', 'B', 'C'] })
  @IsOptional()
  @IsInField(['A', 'B', 'C'])
  source?: 'A' | 'B' | 'C'

  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(500) upstreamUrl?: string
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(120) providerName?: string

  @ApiPropertyOptional({ description: 'Model C provider share in basis points' })
  @IsOptional()
  @IsIntField()
  @MinField(0)
  @MaxField(10_000)
  shareBps?: number

  @ApiPropertyOptional({ example: '0.01', description: 'Cost per call, decimal USDC' })
  @IsOptional()
  @MatchesField(USDC)
  cost?: string

  @ApiPropertyOptional({ description: 'Cache TTL in seconds; 0 disables caching' })
  @IsOptional()
  @IsIntField()
  @MinField(0)
  @MaxField(2_592_000)
  cacheTtl?: number

  @ApiPropertyOptional({ type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  sample?: Record<string, unknown>
}

export class UpdateProductDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsStringField()
  @IsNotEmptyField()
  @MaxLengthField(120)
  name?: string

  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(2000) description?: string
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(60) category?: string
  @ApiPropertyOptional() @IsOptional() @MatchesField(USDC) price?: string

  @ApiPropertyOptional({ enum: ['active', 'draft'] })
  @IsOptional()
  @IsInField(['active', 'draft'])
  status?: 'active' | 'draft'

  @ApiPropertyOptional()
  @IsOptional()
  @IsIntField()
  @MinField(0)
  @MaxField(1_000_000)
  stock?: number
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(500) imageUrl?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsIntField()
  @MinField(1)
  @MaxField(10_000_000)
  credits?: number

  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(500) upstreamUrl?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsIntField()
  @MinField(0)
  @MaxField(2_592_000)
  cacheTtl?: number

  @ApiPropertyOptional() @IsOptional() @MatchesField(USDC) cost?: string
  @ApiPropertyOptional()
  @IsOptional()
  @IsIntField()
  @MinField(0)
  @MaxField(10_000)
  shareBps?: number
}

export class ImportCsvDto {
  @ApiProperty({ description: 'Raw CSV content including the header line' })
  @IsStringField()
  @IsNotEmptyField()
  @MaxLengthField(500_000)
  csv: string
}

export class AdvanceOrderDto {
  @ApiProperty({ enum: ['shipped', 'completed'] })
  @IsInField(['shipped', 'completed'])
  status: 'shipped' | 'completed'
}

export class CheckoutItemDto {
  @ApiProperty() @MatchesField(SLUG) slug: string
  @ApiProperty() @IsIntField() @MinField(1) @MaxField(999) quantity: number
}

export class CheckoutDto {
  @ApiProperty({ type: () => CheckoutItemDto, isArray: true })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => CheckoutItemDto)
  items: CheckoutItemDto[]

  @ApiProperty() @IsStringField() @IsNotEmptyField() @MaxLengthField(120) customerName: string
  @ApiProperty() @IsEmailField() customerEmail: string
  @ApiProperty() @IsStringField() @IsNotEmptyField() @MaxLengthField(500) shippingAddress: string
}

export class TopUpDto {
  @ApiProperty({ description: 'Slug of a prepaid_package product' })
  @MatchesField(SLUG)
  slug: string
}

export class SignPaymentDto {
  @ApiProperty() @MatchesField(SLUG) slug: string
  @ApiProperty({ enum: ['exact', 'credit'] }) @IsInField(['exact', 'credit']) scheme:
    | 'exact'
    | 'credit'
}

export class SetBusinessStatusDto {
  @ApiProperty({ enum: ['active', 'suspended'] })
  @IsInField(['active', 'suspended'])
  status: 'active' | 'suspended'
}

export class SetProductStatusDto {
  @ApiProperty({ enum: ['active', 'hidden'] })
  @IsInField(['active', 'hidden'])
  status: 'active' | 'hidden'
}

export class CreateProviderDto {
  @ApiProperty() @IsStringField() @IsNotEmptyField() @MaxLengthField(120) name: string
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(200) contractRef?: string

  @ApiProperty({ example: 9000, description: 'Provider share in basis points' })
  @IsIntField()
  @MinField(0)
  @MaxField(10_000)
  shareBps: number

  @ApiPropertyOptional() @IsOptional() @MatchesField(ADDRESS) payoutAddress?: string
}

export class UpdateProviderDto {
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(200) contractRef?: string
  @ApiPropertyOptional()
  @IsOptional()
  @IsIntField()
  @MinField(0)
  @MaxField(10_000)
  shareBps?: number
  @ApiPropertyOptional() @IsOptional() @MatchesField(ADDRESS) payoutAddress?: string

  @ApiPropertyOptional({ enum: ['active', 'suspended'] })
  @IsOptional()
  @IsInField(['active', 'suspended'])
  status?: 'active' | 'suspended'
}

export class CreateDatasetDto {
  @ApiProperty() @IsStringField() @IsNotEmptyField() @MaxLengthField(60) providerId: string
  @ApiProperty() @IsStringField() @IsNotEmptyField() @MaxLengthField(160) name: string
  @ApiProperty({ example: '1000' }) @MatchesField(USDC) acquisitionCost: string
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(500) rights?: string
  @ApiProperty() @IsStringField() @IsNotEmptyField() @MaxLengthField(300) storageRef: string
}

export class SetDatasetRightsDto {
  @ApiProperty({ enum: ['approved', 'rejected'] })
  @IsInField(['approved', 'rejected'])
  rightsStatus: 'approved' | 'rejected'
}

export class UpdateSettingsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsIntField()
  @MinField(0)
  @MaxField(5000)
  platformFeeBps?: number
  @ApiPropertyOptional()
  @IsOptional()
  @IsIntField()
  @MinField(0)
  @MaxField(5000)
  signetFeeBps?: number
  @ApiPropertyOptional()
  @IsOptional()
  @IsIntField()
  @MinField(0)
  @MaxField(10_000)
  commissionBps?: number
}
