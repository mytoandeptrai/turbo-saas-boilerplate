import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Logger,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger'

import { IngestVisaSourcesUseCase } from '@/modules/visa-pathways/application/use-cases/ingest-visa-sources.use-case'
import { MatchVisaPathwaysUseCase } from '@/modules/visa-pathways/application/use-cases/match-visa-pathways.use-case'
import { SearchVisaPathwaysUseCase } from '@/modules/visa-pathways/application/use-cases/search-visa-pathways.use-case'
import {
  ApplicantProfileDto,
  IngestVisaRequestDto,
  MatchVisaPathwaysRequestDto,
  VisaPathwayQueryDto,
} from '@/modules/visa-pathways/presentation/dtos/visa-pathway-query.dto'
import {
  IngestVisaResponseDto,
  VisaPathwayDto,
  VisaPathwayListResponseDto,
  VisaPathwayMatchResponseDto,
} from '@/modules/visa-pathways/presentation/dtos/visa-pathway-response.dto'
import { Public } from '@/shared-kernel/infrastructure/decorators/public.decorator'
import { Roles } from '@/shared-kernel/infrastructure/decorators/roles.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'

@ApiTags('Visa Pathways')
@Controller('v1/visa-pathways')
export class VisaPathwayController {
  private readonly logger = new Logger(VisaPathwayController.name)

  constructor(
    private readonly searchPathways: SearchVisaPathwaysUseCase,
    private readonly matchPathways: MatchVisaPathwaysUseCase,
    private readonly ingestSources: IngestVisaSourcesUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-cache')
  @Public()
  @UseEnvelope()
  @ApiOperation({
    summary: 'Search visa pathways by country, category and applicant details',
    description:
      'Applicant details are optional. When any is given, pathways the applicant ' +
      'cannot qualify for are left out and the rest carry an assessment.',
  })
  @ApiResponse({ status: 200, type: VisaPathwayListResponseDto })
  async search(@Query() query: VisaPathwayQueryDto): Promise<VisaPathwayListResponseDto> {
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 20
    const { data, total } = await this.searchPathways.execute({ ...query, page, pageSize })

    return {
      object: 'list',
      data: data.map(({ pathway, assessment }) => VisaPathwayDto.from(pathway, assessment)),
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
    }
  }

  @Post('match')
  @Public()
  @HttpCode(200)
  @ApiOperation({
    summary: 'Match an applicant profile against every visa pathway',
    description:
      'Evaluates age, education, English and funds against each pathway, then its ' +
      'quota and ballot status. Pathways out of reach are returned too, with the failing criteria.',
  })
  @ApiResponse({ status: 200, type: VisaPathwayMatchResponseDto })
  async match(@Body() dto: MatchVisaPathwaysRequestDto): Promise<VisaPathwayMatchResponseDto> {
    const matches = await this.matchPathways.execute(dto)
    return {
      data: matches.map(({ pathway, assessment }) => VisaPathwayDto.from(pathway, assessment)),
    }
  }

  @Post('ingest')
  @HttpCode(202)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Crawl official visa pages through the LLM extraction pipeline (ADMIN only)',
    description:
      'Runs in the background; follow its outcome through GET /scholarships/crawler-logs.',
  })
  @ApiResponse({ status: 202, type: IngestVisaResponseDto })
  ingest(@Body() dto: IngestVisaRequestDto): IngestVisaResponseDto {
    const accepted = this.ingestSources.listUrls(dto.url)
    this.ingestSources.executeMany(accepted).catch((error: unknown) => {
      this.logger.error('Visa ingestion run aborted', error)
    })
    return { accepted }
  }

  @Get(':id')
  @Header('Cache-Control', 'no-cache')
  @Public()
  @ApiOperation({ summary: 'Get one visa pathway, assessed when applicant details are given' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: VisaPathwayDto })
  @ApiResponse({ status: 404, description: 'Visa pathway not found' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() profile: ApplicantProfileDto,
  ): Promise<VisaPathwayDto> {
    const { pathway, assessment } = await this.searchPathways.findById(id, profile)
    return VisaPathwayDto.from(pathway, assessment)
  }
}
