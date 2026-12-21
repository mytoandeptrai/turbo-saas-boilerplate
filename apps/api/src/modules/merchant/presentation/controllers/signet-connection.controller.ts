import { Body, Controller, Delete, Get, HttpCode, Post, UseInterceptors } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { SignetConnectionService } from '@/modules/merchant/application/services/signet-connection.service'
import { ConnectSignetDto } from '@/modules/merchant/presentation/dtos/merchant-request.dto'
import { SignetConnectionDto } from '@/modules/merchant/presentation/dtos/merchant-response.dto'
import { User } from '@/shared-kernel/infrastructure/decorators/current-user.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

@ApiTags('marketplace-seller')
@ApiBearerAuth()
@UseInterceptors(RevalidateInterceptor)
@Controller('marketplace/seller/signet')
export class SignetConnectionController {
  constructor(private readonly connections: SignetConnectionService) {}

  @Get()
  @ApiOperation({ summary: 'Signet connection of my merchant' })
  @ApiResponse({ status: 200, type: SignetConnectionDto })
  async status(@User() user: AuthUser): Promise<SignetConnectionDto> {
    return SignetConnectionDto.from(await this.connections.status(user))
  }

  @Post()
  @HttpCode(200)
  @ApiOperation({
    summary: 'Connect a Signet business by API key',
    description:
      'The first key binds the merchant; later keys must belong to the same Signet merchant. ' +
      'Only one business is connected at a time. The key is stored encrypted and never returned.',
  })
  @ApiResponse({ status: 200, type: SignetConnectionDto })
  @ApiResponse({ status: 409, description: 'Key of another merchant, or a business is connected' })
  @ApiResponse({ status: 422, description: 'Invalid API key' })
  async connect(
    @User() user: AuthUser,
    @Body() dto: ConnectSignetDto,
  ): Promise<SignetConnectionDto> {
    return SignetConnectionDto.from(await this.connections.connect(user, dto.apiKey))
  }

  @Delete()
  @ApiOperation({ summary: 'Disconnect the connected business; its products stay' })
  @ApiResponse({ status: 200, type: SignetConnectionDto })
  async disconnect(@User() user: AuthUser): Promise<SignetConnectionDto> {
    return SignetConnectionDto.from(await this.connections.disconnect(user))
  }
}
