import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional } from 'class-validator'

import { IsInField, MatchesField } from '@/shared-kernel/infrastructure/decorators/validators'

// Every product_id a CSV upload accepts
const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/

export class SignPaymentDto {
  @ApiProperty() @MatchesField(SLUG) slug: string
  @ApiProperty({ enum: ['exact', 'credit'] }) @IsInField(['exact', 'credit']) scheme:
    | 'exact'
    | 'credit'

  @ApiPropertyOptional({
    enum: ['verify_failure', 'settle_failure'],
    description: 'Mock Signet only: sign as the payer that fails verification or settlement',
  })
  @IsOptional()
  @IsInField(['verify_failure', 'settle_failure'])
  simulate?: 'verify_failure' | 'settle_failure'
}
