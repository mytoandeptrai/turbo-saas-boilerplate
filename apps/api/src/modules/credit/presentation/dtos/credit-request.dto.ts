import { ApiProperty } from '@nestjs/swagger'

import { MatchesField } from '@/shared-kernel/infrastructure/decorators/validators'

const SLUG = /^[a-z0-9][a-z0-9-]{1,62}$/

export class TopUpDto {
  @ApiProperty({ description: 'Slug of a prepaid_package product' })
  @MatchesField(SLUG)
  slug: string
}
