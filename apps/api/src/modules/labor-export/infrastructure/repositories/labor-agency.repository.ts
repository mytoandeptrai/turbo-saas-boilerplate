import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/app/database/prisma.service'

import type {
  LaborAgencyFilter,
  LaborAgencyRepository,
  Page,
} from '@/modules/labor-export/application/ports/labor-repositories.port'
import type {
  LaborAgency,
  LaborAgencyEntry,
} from '@/modules/labor-export/domain/models/labor-agency'
import type { LaborAgency as LaborAgencyRow } from '@workspace/database'

const toDate = (value: string | null) => (value ? new Date(`${value}T00:00:00Z`) : null)
const toDay = (value: Date | null) => value?.toISOString().slice(0, 10) ?? null

function toDomain(row: LaborAgencyRow): LaborAgency {
  const { createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = row
  return { ...rest, approvedOn: toDay(row.approvedOn), removedOn: toDay(row.removedOn) }
}

@Injectable()
export class LaborAgencyRepositoryImpl implements LaborAgencyRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findPaginated(
    filter: LaborAgencyFilter,
    { page, pageSize }: Page,
  ): Promise<{ data: LaborAgency[]; total: number; lastVerifiedAt: Date | null }> {
    const contains = filter.search
      ? { contains: filter.search, mode: 'insensitive' as const }
      : undefined
    const where = {
      ...(filter.status && { status: filter.status }),
      ...(filter.country && { country: filter.country }),
      ...(contains && {
        OR: [{ name: contains }, { registryNumber: contains }, { address: contains }],
      }),
    }
    const [rows, total, newest] = await Promise.all([
      this.prisma.laborAgency.findMany({
        where,
        orderBy: [{ status: 'asc' }, { name: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.laborAgency.count({ where }),
      this.prisma.laborAgency.aggregate({ _max: { lastVerifiedAt: true } }),
    ])
    return {
      data: rows.map((row) => toDomain(row)),
      total,
      lastVerifiedAt: newest._max.lastVerifiedAt,
    }
  }

  async findByCountry(country: string): Promise<LaborAgency[]> {
    const rows = await this.prisma.laborAgency.findMany({ where: { country } })
    return rows.map((row) => toDomain(row))
  }

  async upsertMany(entries: LaborAgencyEntry[]): Promise<number> {
    const lastVerifiedAt = new Date()
    for (const entry of entries) {
      const values = {
        ...entry,
        approvedOn: toDate(entry.approvedOn),
        removedOn: toDate(entry.removedOn),
        lastVerifiedAt,
      }
      // The list of removed organisations carries no address or website
      const { address, website, ...kept } = values
      await this.prisma.laborAgency.upsert({
        where: { registryNumber: entry.registryNumber },
        create: values,
        update: { ...kept, ...(address && { address }), ...(website && { website }) },
      })
    }
    return entries.length
  }
}
