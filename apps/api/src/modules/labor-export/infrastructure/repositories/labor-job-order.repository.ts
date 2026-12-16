import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/app/database/prisma.service'

import type {
  LaborJobOrderFilter,
  LaborJobOrderRepository,
} from '@/modules/labor-export/application/ports/labor-repositories.port'
import type {
  LaborJobOrder,
  LaborJobOrderDraft,
} from '@/modules/labor-export/domain/models/labor-job-order'
import type { LaborJobOrder as LaborJobOrderRow } from '@workspace/database'

const toDate = (value: string | null) => (value ? new Date(`${value}T00:00:00Z`) : null)
const toDay = (value: Date | null) => value?.toISOString().slice(0, 10) ?? null

function toDomain(row: LaborJobOrderRow): LaborJobOrder {
  const { createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = row
  return { ...rest, deadline: toDay(row.deadline), interviewDate: toDay(row.interviewDate) }
}

@Injectable()
export class LaborJobOrderRepositoryImpl implements LaborJobOrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filter: LaborJobOrderFilter): Promise<LaborJobOrder[]> {
    const contains = filter.search
      ? { contains: filter.search, mode: 'insensitive' as const }
      : undefined
    const rows = await this.prisma.laborJobOrder.findMany({
      where: {
        ...(filter.countries?.length && { country: { in: filter.countries } }),
        ...(filter.sourceType && { sourceType: filter.sourceType }),
        ...(contains && {
          OR: [
            { title: contains },
            { industry: contains },
            { location: contains },
            { employer: contains },
          ],
        }),
      },
      orderBy: [{ lastCrawledAt: 'desc' }, { createdAt: 'desc' }],
    })
    return rows.map((row) => toDomain(row))
  }

  async findById(id: string): Promise<LaborJobOrder | null> {
    const row = await this.prisma.laborJobOrder.findUnique({ where: { id } })
    return row ? toDomain(row) : null
  }

  async upsert(draft: LaborJobOrderDraft): Promise<void> {
    const values = {
      ...draft,
      deadline: toDate(draft.deadline),
      interviewDate: toDate(draft.interviewDate),
      lastCrawledAt: new Date(),
    }
    await this.prisma.laborJobOrder.upsert({
      where: { sourceUrl: draft.sourceUrl },
      create: values,
      update: values,
    })
  }

  async markSeen(sourceUrl: string): Promise<void> {
    await this.prisma.laborJobOrder.updateMany({
      where: { sourceUrl },
      data: { lastCrawledAt: new Date() },
    })
  }
}
