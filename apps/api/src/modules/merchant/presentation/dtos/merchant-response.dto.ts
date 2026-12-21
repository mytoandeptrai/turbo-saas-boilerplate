import { ApiProperty } from '@nestjs/swagger'

import {
  ListResponseDto,
  OffsetListResponseDto,
} from '@/shared-kernel/infrastructure/dtos/list-response.dto'

import type { BusinessListing } from '@/modules/merchant/application/ports/business.repository.port'
import type { SignetConnection } from '@/modules/merchant/application/services/signet-connection.service'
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
  @ApiProperty({ description: 'Merchant id at Signet' }) merchantId: string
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
      merchantId: business.signetMerchantId,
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

export class MerchantAccountDto {
  @ApiProperty() id: string
  @ApiProperty() name: string
  @ApiProperty({ type: String, nullable: true, description: 'Set by the first Signet connection' })
  signetMerchantId: string | null
}

export class WalletDto {
  @ApiProperty({ enum: ['base'] }) network: string
  @ApiProperty() address: string
}

export class ConnectedBusinessDto {
  @ApiProperty() id: string
  @ApiProperty() slug: string
  @ApiProperty() name: string
  @ApiProperty() signetBusinessId: string
  @ApiProperty({ description: 'Last four characters of the stored API key' }) apiKeyLast4: string
  @ApiProperty({ type: () => WalletDto, isArray: true }) wallets: WalletDto[]
  @ApiProperty() productCount: number
}

export class SignetConnectionDto {
  @ApiProperty({ type: () => MerchantAccountDto }) merchant: MerchantAccountDto
  @ApiProperty({ type: () => ConnectedBusinessDto, nullable: true })
  business: ConnectedBusinessDto | null

  static from(connection: SignetConnection): SignetConnectionDto {
    const { merchant, business: listing } = connection
    return {
      merchant,
      business: listing
        ? {
            id: listing.business.id,
            slug: listing.business.slug,
            name: listing.business.name,
            signetBusinessId: listing.business.signetBusinessId,
            apiKeyLast4: listing.business.apiKeyLast4 ?? '',
            wallets: listing.business.wallets,
            productCount: listing.productCount,
          }
        : null,
    }
  }
}

export class MeDto {
  @ApiProperty() email: string
  @ApiProperty({ description: 'Sandbox wallet used as the payer address' }) wallet: string
  @ApiProperty() isAdmin: boolean
  @ApiProperty({ type: () => MerchantAccountDto, nullable: true })
  merchant: MerchantAccountDto | null
  @ApiProperty({ type: () => BusinessDto, isArray: true }) businesses: BusinessDto[]
}
