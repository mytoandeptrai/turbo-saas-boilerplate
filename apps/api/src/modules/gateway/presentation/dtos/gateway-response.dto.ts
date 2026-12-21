import { ApiProperty } from '@nestjs/swagger'

export class PaymentRequirementExtraDto {
  @ApiProperty() productId: string
  @ApiProperty() businessId: string
  @ApiProperty() decimals: number
}

export class PaymentRequirementDto {
  @ApiProperty({ enum: ['exact', 'credit'] }) scheme: string
  @ApiProperty() network: string
  @ApiProperty() maxAmountRequired: string
  @ApiProperty() asset: string
  @ApiProperty() payTo: string
  @ApiProperty() resource: string
  @ApiProperty() description: string
  @ApiProperty() mimeType: string
  @ApiProperty() maxTimeoutSeconds: number
  @ApiProperty({ type: () => PaymentRequirementExtraDto }) extra: PaymentRequirementExtraDto
}

export class PaymentRequiredDto {
  @ApiProperty() x402Version: number
  @ApiProperty() error: string
  @ApiProperty({ type: () => PaymentRequirementDto, isArray: true })
  accepts: PaymentRequirementDto[]
}

export class SignedPaymentDto {
  @ApiProperty() x402Version: number
  @ApiProperty({ enum: ['exact', 'credit'] }) scheme: string
  @ApiProperty() network: string
  @ApiProperty() from: string
  @ApiProperty() to: string
  @ApiProperty() value: string
  @ApiProperty() resource: string
  @ApiProperty() nonce: string
  @ApiProperty() validBefore: number
  @ApiProperty() signature: string
}

export class SignResultDto {
  @ApiProperty({ description: 'Base64 value for the X-PAYMENT header' }) header: string
  @ApiProperty({ type: () => SignedPaymentDto }) payment: SignedPaymentDto
}
