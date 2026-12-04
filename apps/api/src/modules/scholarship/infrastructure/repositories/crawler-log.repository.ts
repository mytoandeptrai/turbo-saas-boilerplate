import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/app/database/prisma.service'

import type {
  CrawlerLogEntry,
  CrawlerLogRepository,
} from '@/modules/scholarship/application/ports/crawler-log.repository.port'
import type {
  CrawlLogRecord,
  CrawlRunLog,
  CrawlRunProgress,
  CrawlRunSource,
} from '@/shared-kernel/application/ports/crawl-run-log.port'

@Injectable()
export class CrawlerLogRepositoryImpl implements CrawlerLogRepository, CrawlRunLog {
  constructor(private readonly prisma: PrismaService) {}

  async record(entry: CrawlerLogEntry): Promise<void> {
    await this.prisma.crawlerLog.create({ data: entry })
  }

  async findLastSuccessfulHash(targetUrl: string): Promise<string | null> {
    const row = await this.prisma.crawlerLog.findFirst({
      where: { targetUrl, status: 'SUCCESS', contentHash: { not: null } },
      orderBy: { createdAt: 'desc' },
      select: { contentHash: true },
    })
    return row?.contentHash ?? null
  }

  async start(source: CrawlRunSource): Promise<string> {
    const row = await this.prisma.crawlerLog.create({
      data: {
        targetUrl: `run:${source}`,
        status: 'RUNNING',
        source,
        pagesProcessed: 0,
        runDurationMs: 0,
      },
      select: { id: true },
    })
    return row.id
  }

  async update(id: string, progress: CrawlRunProgress): Promise<void> {
    await this.prisma.crawlerLog.update({ where: { id }, data: progress })
  }

  async failUnfinished(reason: string): Promise<number> {
    const { count } = await this.prisma.crawlerLog.updateMany({
      where: { status: 'RUNNING' },
      data: { status: 'FAILED', errorDetails: reason },
    })
    return count
  }

  async findPaginated(
    page: number,
    pageSize: number,
  ): Promise<{ data: CrawlLogRecord[]; total: number; running: number }> {
    const [data, total, running] = await Promise.all([
      this.prisma.crawlerLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        omit: { contentHash: true },
      }),
      this.prisma.crawlerLog.count(),
      this.prisma.crawlerLog.count({ where: { status: 'RUNNING' } }),
    ])
    return { data, total, running }
  }
}
