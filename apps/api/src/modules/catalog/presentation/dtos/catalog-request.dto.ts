import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsObject, IsOptional } from 'class-validator'

import {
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

import type { ProductSort } from '@/modules/catalog/application/ports/product.repository.port'
import type { CatalogSort } from '@/modules/catalog/application/services/catalog.service'

const USDC = /^\d+(\.\d{1,6})?$/
const SLUG = /^[a-z0-9][a-z0-9-]{1,62}$/
const PRODUCT_TYPES = ['ecommerce', 'api', 'prepaid_package']
const PRODUCT_STATUSES = ['active', 'draft', 'hidden']
const MANAGED_SORTS = ['newest', 'price_asc', 'price_desc']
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
  sort?: CatalogSort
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

  @ApiPropertyOptional({ enum: PRODUCT_STATUSES })
  @IsOptional()
  @IsInField(PRODUCT_STATUSES)
  status?: string

  @ApiPropertyOptional({ enum: MANAGED_SORTS, default: 'newest' })
  @IsOptional()
  @IsInField(MANAGED_SORTS)
  sort?: ProductSort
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

export class SetProductStatusDto {
  @ApiProperty({ enum: ['active', 'hidden'] })
  @IsInField(['active', 'hidden'])
  status: 'active' | 'hidden'
}

export class DiscoveryQueryDto {
  @ApiPropertyOptional({ description: 'Matches the product id, name and description' })
  @IsOptional()
  @IsStringField()
  @MaxLengthField(100)
  q?: string
}
