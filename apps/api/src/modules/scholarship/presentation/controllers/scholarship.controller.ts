import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger'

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

const DEFAULT_INGEST_LIMIT = 5

@ApiTags('Scholarships')
@ApiBearerAuth()
@Controller('scholarships')
export class ScholarshipController {
  constructor(
    private readonly searchScholarships: SearchScholarshipsUseCase,
    private readonly ingestSource: IngestScholarshipSourceUseCase,
  ) {}

  @Get()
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
  @HttpCode(200)
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Crawl a source and extract its scholarships with the LLM pipeline (ADMIN only)',
  })
  @ApiResponse({ status: 200, type: IngestResponseDto })
  @ApiResponse({ status: 400, description: 'Neither "url" nor "source" was given' })
  async ingest(@Body() dto: IngestRequestDto): Promise<IngestResponseDto> {
    if (dto.url) {
      return { results: [await this.ingestSource.execute(dto.url)] }
    }
    if (dto.source) {
      const limit = dto.limit ?? DEFAULT_INGEST_LIMIT
      return { results: await this.ingestSource.executeForSource(dto.source, limit) }
    }
    throw new BadRequestException({
      code: ErrorCode.BAD_REQUEST,
      message: 'Provide either "url" or "source"',
    })
  }

  @Get('crawler-logs')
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
