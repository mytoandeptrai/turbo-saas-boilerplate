import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/app/database/prisma.service'

import type {
  CrawlerLog,
  CrawlerLogEntry,
  CrawlerLogRepository,
} from '@/modules/scholarship/application/ports/crawler-log.repository.port'

@Injectable()
export class CrawlerLogRepositoryImpl implements CrawlerLogRepository {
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

  async findPaginated(
    page: number,
    pageSize: number,
  ): Promise<{ data: CrawlerLog[]; total: number }> {
    const [data, total] = await Promise.all([
      this.prisma.crawlerLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.crawlerLog.count(),
    ])
    return { data, total }
  }
}
