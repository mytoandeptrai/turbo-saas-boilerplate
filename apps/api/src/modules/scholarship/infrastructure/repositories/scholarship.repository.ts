import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/app/database/prisma.service'
import {
  eligibilityWhere,
  toEligibility,
} from '@/modules/scholarship/infrastructure/repositories/eligibility.mapper'

import type {
  ScholarshipRepository,
  ScholarshipSearchCriteria,
} from '@/modules/scholarship/application/ports/scholarship.repository.port'
import type { Scholarship, ScholarshipDraft } from '@/modules/scholarship/domain/models/scholarship'
import type { Prisma, Scholarship as ScholarshipRow } from '@workspace/database'

@Injectable()
export class ScholarshipRepositoryImpl implements ScholarshipRepository {
  constructor(private readonly prisma: PrismaService) {}

  async search(
    criteria: ScholarshipSearchCriteria,
  ): Promise<{ data: Scholarship[]; total: number }> {
    const where: Prisma.ScholarshipWhereInput = {
      ...(criteria.q && {
        OR: [
          { title: { contains: criteria.q, mode: 'insensitive' } },
          { description: { contains: criteria.q, mode: 'insensitive' } },
        ],
      }),
      ...(criteria.countryCodes?.length && { countryCode: { in: criteria.countryCodes } }),
      ...(criteria.degreeLevels?.length && { degreeLevels: { hasSome: criteria.degreeLevels } }),
      ...(criteria.fundingTypes && { fundingType: { in: criteria.fundingTypes } }),
      AND: eligibilityWhere(criteria),
    }

    const [rows, total] = await Promise.all([
      this.prisma.scholarship.findMany({
        where,
        orderBy: [
          { [criteria.sortBy]: { sort: criteria.sortOrder, nulls: 'last' } },
          { id: 'asc' },
        ],
        skip: (criteria.page - 1) * criteria.pageSize,
        take: criteria.pageSize,
      }),
      this.prisma.scholarship.count({ where }),
    ])

    return { data: rows.map((row) => toDomain(row)), total }
  }

  async findBySlug(slug: string): Promise<Scholarship | null> {
    const row = await this.prisma.scholarship.findUnique({ where: { slug } })
    return row ? toDomain(row) : null
  }

  async findById(id: string): Promise<Scholarship | null> {
    const row = await this.prisma.scholarship.findUnique({ where: { id } })
    return row ? toDomain(row) : null
  }

  async findByProgramId(programId: string): Promise<Scholarship[]> {
    const rows = await this.prisma.scholarship.findMany({
      where: { programs: { some: { programId } } },
      orderBy: [{ fundingType: 'asc' }, { title: 'asc' }],
    })
    return rows.map((row) => toDomain(row))
  }

  async isMappedToProgram(scholarshipId: string, programId: string): Promise<boolean> {
    const mapping = await this.prisma.scholarshipProgramMapping.findUnique({
      where: { scholarshipId_programId: { scholarshipId, programId } },
    })
    return mapping !== null
  }

  async replaceForSource(
    sourceUrl: string,
    drafts: { draft: ScholarshipDraft; programIds: string[] }[],
  ): Promise<number> {
    await this.prisma.$transaction(async (tx) => {
      await tx.scholarship.deleteMany({
        where: { sourceUrl, slug: { notIn: drafts.map(({ draft }) => draft.slug) } },
      })
      for (const { draft, programIds } of drafts) {
        const data = toRow(draft)
        const { id } = await tx.scholarship.upsert({
          where: { slug: draft.slug },
          create: data,
          update: data,
          select: { id: true },
        })
        await tx.scholarshipProgramMapping.deleteMany({ where: { scholarshipId: id } })
        await tx.scholarshipProgramMapping.createMany({
          data: programIds.map((programId) => ({ scholarshipId: id, programId })),
        })
      }
    })
    return drafts.length
  }

  async touchSource(sourceUrl: string, crawledAt: Date): Promise<void> {
    await this.prisma.scholarship.updateMany({
      where: { sourceUrl },
      data: { lastCrawledAt: crawledAt },
    })
  }
}

function toRow(draft: ScholarshipDraft): Prisma.ScholarshipCreateInput {
  const { coverage, eligibility, ...rest } = draft
  return {
    ...rest,
    ...coverage,
    minGpa: eligibility.minGpa,
    gpaScale: eligibility.gpaScale,
    minIelts: eligibility.minIelts,
    minToefl: eligibility.minToefl,
  }
}

function toDomain(row: ScholarshipRow): Scholarship {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    provider: row.provider,
    countryCode: row.countryCode,
    description: row.description,
    fundingType: row.fundingType,
    currency: row.currency,
    degreeLevels: row.degreeLevels,
    coverage: {
      coversTuition: row.coversTuition,
      tuitionCoveragePercent: row.tuitionCoveragePercent.toNumber(),
      coversAccommodation: row.coversAccommodation,
      monthlyStipendAmount: row.monthlyStipendAmount?.toNumber() ?? null,
      coversHealthInsurance: row.coversHealthInsurance,
      coversAirfare: row.coversAirfare,
    },
    applicationStart: row.applicationStart,
    deadline: row.deadline,
    intakeYear: row.intakeYear,
    intakeSemester: row.intakeSemester,
    requiresNomination: row.requiresNomination,
    eligibility: toEligibility(row),
    sourceUrl: row.sourceUrl,
    sourceHash: row.sourceHash,
    lastCrawledAt: row.lastCrawledAt,
  }
}
