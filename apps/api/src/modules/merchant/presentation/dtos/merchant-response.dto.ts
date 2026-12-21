import { ApiProperty } from '@nestjs/swagger'

import {
  ListResponseDto,
  OffsetListResponseDto,
} from '@/shared-kernel/infrastructure/dtos/list-response.dto'

import type { BusinessListing } from '@/modules/merchant/application/ports/business.repository.port'
import type { Business } from '@/modules/merchant/domain/aggregates/business.aggregate'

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

  static fromDomain(business: Business, productCount = 0): BusinessDto {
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
      smartAccounts: business.smartAccounts,
      productCount,
      createdAt: business.createdAt,
    }
  }

  static fromListing(listing: BusinessListing): BusinessDto {
    return BusinessDto.fromDomain(listing.business, listing.productCount)
  }
}

export class BusinessListDto extends ListResponseDto<BusinessDto> {
  @ApiProperty({ type: () => BusinessDto, isArray: true })
  declare data: BusinessDto[]
}

export class BusinessPageDto extends OffsetListResponseDto<BusinessDto> {
  @ApiProperty({ type: () => BusinessDto, isArray: true })
  declare data: BusinessDto[]
}

export class MeDto {
  @ApiProperty() email: string
  @ApiProperty({ description: 'Sandbox wallet used as the payer address' }) wallet: string
  @ApiProperty() isAdmin: boolean
  @ApiProperty({ type: () => BusinessDto, isArray: true }) businesses: BusinessDto[]
}
