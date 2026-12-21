import { Controller, Get, Header, Query, Req } from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { CatalogService } from '@/modules/catalog/application/services/catalog.service'
import { DiscoveryQueryDto } from '@/modules/catalog/presentation/dtos/catalog-request.dto'
import { DiscoveryDto } from '@/modules/catalog/presentation/dtos/catalog-response.dto'
import { Public } from '@/shared-kernel/infrastructure/decorators/public.decorator'

import type { Request } from 'express'

@ApiTags('agent')
@Public()
@Controller('discovery')
export class DiscoveryController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  // Prices and products change with every catalog upload: agents must not read a cached list
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Discover paid data APIs (for agents, no sign-in)',
    description: 'Active products only. Upstream URLs and credentials are never exposed.',
  })
  @ApiResponse({ status: 200, type: DiscoveryDto })
  discover(@Query() query: DiscoveryQueryDto, @Req() request: Request): Promise<DiscoveryDto> {
    return this.catalog.discover(query, `${request.protocol}://${request.get('host') ?? ''}`)
  }
}
