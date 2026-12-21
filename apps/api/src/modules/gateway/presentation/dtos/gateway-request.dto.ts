import { ApiProperty } from '@nestjs/swagger'

import { IsInField, MatchesField } from '@/shared-kernel/infrastructure/decorators/validators'

const SLUG = /^[a-z0-9][a-z0-9-]{1,62}$/

export class SignPaymentDto {
  @ApiProperty() @MatchesField(SLUG) slug: string
  @ApiProperty({ enum: ['exact', 'credit'] }) @IsInField(['exact', 'credit']) scheme:
    | 'exact'
    | 'credit'
}
