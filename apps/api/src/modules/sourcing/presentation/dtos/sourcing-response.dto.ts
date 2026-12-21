import { ApiProperty } from '@nestjs/swagger'

import {
  ListResponseDto,
  OffsetListResponseDto,
} from '@/shared-kernel/infrastructure/dtos/list-response.dto'

const AMOUNT = { description: 'USDC amount in base units (6 decimals)', example: '50000' }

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

export class ProviderPageDto extends OffsetListResponseDto<ProviderDto> {
  @ApiProperty({ type: () => ProviderDto, isArray: true })
  declare data: ProviderDto[]
}

export class DatasetPageDto extends OffsetListResponseDto<DatasetDto> {
  @ApiProperty({ type: () => DatasetDto, isArray: true })
  declare data: DatasetDto[]
}
