import { Controller, Get, Header, Param, ParseUUIDPipe, Query } from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { SearchLaborUseCase } from '@/modules/labor-export/application/use-cases/search-labor.use-case'
import {
  LaborAgencyQueryDto,
  LaborJobOrderQueryDto,
  LaborProgramQueryDto,
} from '@/modules/labor-export/presentation/dtos/labor-query.dto'
import {
  LaborAgencyDto,
  LaborAgencyListResponseDto,
  LaborJobOrderDto,
  LaborJobOrderListResponseDto,
  LaborProgramDto,
  LaborProgramListResponseDto,
} from '@/modules/labor-export/presentation/dtos/labor-response.dto'
import { Public } from '@/shared-kernel/infrastructure/decorators/public.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'

/** Read-only information; the API takes no applications or applicant details. */
@ApiTags('Labor Export')
@Controller('v1/labor')
export class LaborExportController {
  constructor(private readonly searchLabor: SearchLaborUseCase) {}

  @Get('programs')
  @Header('Cache-Control', 'no-cache')
  @Public()
  @ApiOperation({ summary: 'List overseas employment programmes' })
  @ApiResponse({ status: 200, type: LaborProgramListResponseDto })
  async programs(@Query() query: LaborProgramQueryDto): Promise<LaborProgramListResponseDto> {
    const programs = await this.searchLabor.findPrograms(query)
    return { data: programs.map((program) => LaborProgramDto.from(program)) }
  }

  @Get('programs/:slug')
  @Header('Cache-Control', 'no-cache')
  @Public()
  @ApiOperation({ summary: 'Get one overseas employment programme' })
  @ApiResponse({ status: 200, type: LaborProgramDto })
  async program(@Param('slug') slug: string): Promise<LaborProgramDto> {
    return LaborProgramDto.from(await this.searchLabor.findProgram(slug))
  }

  @Get('job-orders')
  @Header('Cache-Control', 'no-cache')
  @Public()
  @UseEnvelope()
  @ApiOperation({
    summary: 'Search job orders',
    description:
      'Each order is a short summary linking to the page it was taken from. Orders from ' +
      'third-party sites are not verified by any authority; `agencyCheck` reports whether ' +
      'the sending organisation appears in a stored registry.',
  })
  @ApiResponse({ status: 200, type: LaborJobOrderListResponseDto })
  async jobOrders(@Query() query: LaborJobOrderQueryDto): Promise<LaborJobOrderListResponseDto> {
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 20
    const { data, total } = await this.searchLabor.findJobOrders({ ...query, page, pageSize })
    return {
      object: 'list',
      data: data.map((item) => LaborJobOrderDto.from(item)),
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
    }
  }

  @Get('job-orders/:id')
  @Header('Cache-Control', 'no-cache')
  @Public()
  @ApiOperation({ summary: 'Get one job order' })
  @ApiResponse({ status: 200, type: LaborJobOrderDto })
  async jobOrder(@Param('id', ParseUUIDPipe) id: string): Promise<LaborJobOrderDto> {
    return LaborJobOrderDto.from(await this.searchLabor.findJobOrder(id))
  }

  @Get('agencies')
  @Header('Cache-Control', 'no-cache')
  @Public()
  @UseEnvelope()
  @ApiOperation({
    summary: 'Look up sending organisations in the stored registries',
    description:
      'Currently the list of Vietnamese sending organisations approved for technical intern ' +
      'training in Japan, published by OTIT. It is not the Vietnamese licence list of DOLAB.',
  })
  @ApiResponse({ status: 200, type: LaborAgencyListResponseDto })
  async agencies(@Query() query: LaborAgencyQueryDto): Promise<LaborAgencyListResponseDto> {
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 20
    const { data, total, lastVerifiedAt } = await this.searchLabor.findAgencies(
      { search: query.search, status: query.status },
      { page, pageSize },
    )
    return {
      object: 'list',
      data: data.map((agency) => LaborAgencyDto.from(agency)),
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
      lastVerifiedAt: lastVerifiedAt?.toISOString() ?? null,
    }
  }
}
