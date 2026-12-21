import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { ValidateIf } from 'class-validator'

import { MatchesField } from '@/shared-kernel/infrastructure/decorators/validators'

const SLUG = /^[a-z0-9][a-z0-9-]{1,62}$/
const BASE_UNITS = /^\d{1,30}$/

export class TopUpDto {
  @ApiProperty({ description: 'Slug of a prepaid_package product' })
  @MatchesField(SLUG)
  slug: string

  @ApiPropertyOptional({
    description: 'Price the buyer confirmed, in base units. A different current price is a 409.',
    example: '5000000',
  })
  // Not @IsOptional: that would let null through to the price comparison
  @ValidateIf((_, value) => value !== undefined)
  @MatchesField(BASE_UNITS)
  expectedPrice?: string
}
