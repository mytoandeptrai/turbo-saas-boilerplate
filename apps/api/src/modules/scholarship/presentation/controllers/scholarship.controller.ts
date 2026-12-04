import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Logger,
  Param,
  Post,
  Query,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger'

import { SourceKind } from '@/modules/scholarship/application/ports/source-catalog.port'
import { IngestScholarshipSourceUseCase } from '@/modules/scholarship/application/use-cases/ingest-scholarship-source.use-case'
import { SearchScholarshipsUseCase } from '@/modules/scholarship/application/use-cases/search-scholarships.use-case'
import {
  CrawlerLogListResponseDto,
  IngestRequestDto,
  IngestResponseDto,
} from '@/modules/scholarship/presentation/dtos/ingest.dto'
import {
  ScholarshipQueryDto,
  StudentProfileQueryDto,
} from '@/modules/scholarship/presentation/dtos/scholarship-query.dto'
import {
  ScholarshipDetailDto,
  ScholarshipListItemDto,
  ScholarshipListResponseDto,
} from '@/modules/scholarship/presentation/dtos/scholarship-response.dto'
import { Roles } from '@/shared-kernel/infrastructure/decorators/roles.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { OffsetPaginationDto } from '@/shared-kernel/infrastructure/dtos/offset-pagination.dto'
import { ErrorCode } from '@/shared-kernel/infrastructure/enums/error-code'

/** Sitemap pages ingested when no limit is given; the short seed list always runs in full */
const DEFAULT_INGEST_LIMIT = 5
const MAX_INGEST_LIMIT = 50

@ApiTags('Scholarships')
@ApiBearerAuth()
@Controller('scholarships')
export class ScholarshipController {
  private readonly logger = new Logger(ScholarshipController.name)

  constructor(
    private readonly searchScholarships: SearchScholarshipsUseCase,
    private readonly ingestSource: IngestScholarshipSourceUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-cache')
  @UseEnvelope()
  @ApiOperation({
    summary: 'Search scholarships by destination, degree, funding tier and student profile',
  })
  @ApiResponse({ status: 200, type: ScholarshipListResponseDto })
  async search(@Query() query: ScholarshipQueryDto): Promise<ScholarshipListResponseDto> {
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 20
    const { data, total } = await this.searchScholarships.execute({ ...query, page, pageSize })

    return {
      object: 'list',
      data: data.map((item) => ScholarshipListItemDto.fromItem(item)),
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
    }
  }

  @Post('ingest')
  @HttpCode(202)
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Start crawling a source through the LLM extraction pipeline (ADMIN only)',
    description:
      'Extraction can take minutes per page, so the run continues in the background. ' +
      'Follow its outcome through GET /scholarships/crawler-logs.',
  })
  @ApiResponse({ status: 202, type: IngestResponseDto })
  @ApiResponse({ status: 400, description: 'Neither "url" nor "source" was given' })
  async ingest(@Body() dto: IngestRequestDto): Promise<IngestResponseDto> {
    if (!dto.url && !dto.source) {
      throw new BadRequestException({
        code: ErrorCode.BAD_REQUEST,
        message: 'Provide either "url" or "source"',
      })
    }
    const accepted = dto.url
      ? [dto.url]
      : await this.ingestSource.listSourceUrls(
          dto.source!,
          dto.limit ?? (dto.source === SourceKind.SEEDS ? MAX_INGEST_LIMIT : DEFAULT_INGEST_LIMIT),
        )

    this.ingestSource.executeMany(accepted, { force: dto.force }).catch((error: unknown) => {
      this.logger.error('Ingestion run aborted', error)
    })

    return { accepted }
  }

  @Get('crawler-logs')
  @Header('Cache-Control', 'no-store')
  @UseEnvelope()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'List ingestion runs, most recent first (ADMIN only)' })
  @ApiResponse({ status: 200, type: CrawlerLogListResponseDto })
  async crawlerLogs(@Query() query: OffsetPaginationDto): Promise<CrawlerLogListResponseDto> {
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 20
    const { data, total } = await this.ingestSource.findLogs(page, pageSize)

    return {
      object: 'list',
      data: data.map(({ contentHash: _contentHash, ...log }) => log),
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
    }
  }

  @Get(':slug')
  @Header('Cache-Control', 'no-cache')
  @ApiOperation({ summary: 'Get a scholarship with the programs it applies to' })
  @ApiParam({ name: 'slug', example: 'taiwan-moe-scholarship' })
  @ApiResponse({ status: 200, type: ScholarshipDetailDto })
  @ApiResponse({ status: 404, description: 'Scholarship not found' })
  async findBySlug(
    @Param('slug') slug: string,
    @Query() profile: StudentProfileQueryDto,
  ): Promise<ScholarshipDetailDto> {
    return ScholarshipDetailDto.fromDetail(await this.searchScholarships.findBySlug(slug, profile))
  }
}
