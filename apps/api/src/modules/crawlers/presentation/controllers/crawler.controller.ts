import { Body, Controller, Get, Header, HttpCode, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { TriggerCrawlUseCase } from '@/modules/crawlers/application/use-cases/trigger-crawl.use-case'
import {
  CrawlerLogListResponseDto,
  TriggerCrawlRequestDto,
  TriggerCrawlResponseDto,
} from '@/modules/crawlers/presentation/dtos/crawler.dto'
import { Roles } from '@/shared-kernel/infrastructure/decorators/roles.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { OffsetPaginationDto } from '@/shared-kernel/infrastructure/dtos/offset-pagination.dto'

@ApiTags('Crawlers')
@ApiBearerAuth()
@Roles('ADMIN')
@Controller('v1/crawlers')
export class CrawlerController {
  constructor(private readonly triggerCrawl: TriggerCrawlUseCase) {}

  @Post('trigger')
  @HttpCode(202)
  @ApiOperation({
    summary: 'Start a background crawl of a source (ADMIN only)',
    description:
      'Returns at once with the crawler log row that tracks the run. The row stays ' +
      'RUNNING and its page and record counts grow until the crawl finishes.',
  })
  @ApiResponse({ status: 202, type: TriggerCrawlResponseDto })
  @ApiResponse({ status: 409, description: 'A crawl is already running' })
  trigger(@Body() dto: TriggerCrawlRequestDto): Promise<TriggerCrawlResponseDto> {
    return this.triggerCrawl.execute(dto)
  }

  @Get('logs')
  @Header('Cache-Control', 'no-store')
  @UseEnvelope()
  @ApiOperation({ summary: 'List crawl runs and crawled pages, most recent first (ADMIN only)' })
  @ApiResponse({ status: 200, type: CrawlerLogListResponseDto })
  async logs(@Query() query: OffsetPaginationDto): Promise<CrawlerLogListResponseDto> {
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 20
    const { data, total, running } = await this.triggerCrawl.findLogs(page, pageSize)

    return {
      object: 'list',
      data,
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
      running,
    }
  }
}
