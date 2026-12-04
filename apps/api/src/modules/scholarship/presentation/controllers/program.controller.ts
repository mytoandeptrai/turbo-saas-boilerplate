import { Controller, Get, Header, Param, ParseUUIDPipe, Query } from '@nestjs/common'
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger'

import { CalculateNetCostUseCase } from '@/modules/scholarship/application/use-cases/calculate-net-cost.use-case'
import { SearchProgramsUseCase } from '@/modules/scholarship/application/use-cases/search-programs.use-case'
import {
  NetCostQueryDto,
  ProgramQueryDto,
  StudentProfileQueryDto,
} from '@/modules/scholarship/presentation/dtos/scholarship-query.dto'
import {
  NetCostResponseDto,
  ProgramDetailDto,
  ProgramListItemDto,
  ProgramListResponseDto,
} from '@/modules/scholarship/presentation/dtos/scholarship-response.dto'
import { Public } from '@/shared-kernel/infrastructure/decorators/public.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'

@ApiTags('Scholarships')
@Public()
@Controller('programs')
export class ProgramController {
  constructor(
    private readonly searchPrograms: SearchProgramsUseCase,
    private readonly calculateNetCost: CalculateNetCostUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-cache')
  @UseEnvelope()
  @ApiOperation({
    summary: 'Search university programs by destination, degree and student profile',
  })
  @ApiResponse({ status: 200, type: ProgramListResponseDto })
  async search(@Query() query: ProgramQueryDto): Promise<ProgramListResponseDto> {
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 20
    const { data, total } = await this.searchPrograms.execute({ ...query, page, pageSize })

    return {
      object: 'list',
      data: data.map((item) => ProgramListItemDto.fromItem(item)),
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
    }
  }

  @Get(':id')
  @Header('Cache-Control', 'no-cache')
  @ApiOperation({ summary: 'Get a program with the scholarships that apply to it' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: ProgramDetailDto })
  @ApiResponse({ status: 404, description: 'Program not found' })
  async findById(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() profile: StudentProfileQueryDto,
  ): Promise<ProgramDetailDto> {
    return ProgramDetailDto.fromDetail(await this.searchPrograms.findById(id, profile))
  }

  @Get(':id/net-cost')
  @Header('Cache-Control', 'no-cache')
  @ApiOperation({
    summary: 'Real out-of-pocket cost of a program, optionally with a scholarship applied',
    description:
      'Annual net cost = tuition × (1 − tuition coverage) + living cost − stipend, ' +
      'returned in the tuition currency, in VND and in the requested currency.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: NetCostResponseDto })
  @ApiResponse({ status: 400, description: 'Unsupported target currency' })
  @ApiResponse({ status: 404, description: 'Program or scholarship not found' })
  @ApiResponse({ status: 422, description: 'Scholarship does not apply to this program' })
  async netCost(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: NetCostQueryDto,
  ): Promise<NetCostResponseDto> {
    const result = await this.calculateNetCost.execute({
      programId: id,
      scholarshipId: query.scholarshipId,
      currency: query.currency?.toUpperCase(),
    })
    return NetCostResponseDto.fromResult(result)
  }
}
