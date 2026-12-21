import { ApiProperty } from '@nestjs/swagger'

import { ListResponseDto } from '@/shared-kernel/infrastructure/dtos/list-response.dto'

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
