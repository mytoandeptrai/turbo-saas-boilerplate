import { createHash } from 'node:crypto'

import { Inject, Injectable } from '@nestjs/common'
import { Prisma } from '@workspace/database'

import { PrismaService } from '@/app/database/prisma.service'
import { EXCHANGE_RATE_PROVIDER } from '@/modules/scholarship/application/ports/exchange-rate-provider.port'
import { parseApplicationGuide } from '@/modules/scholarship/infrastructure/repositories/application-guide.schema'
import {
  eligibilityWhere,
  toEligibility,
} from '@/modules/scholarship/infrastructure/repositories/eligibility.mapper'
/** Prisma only accepts a `nulls` ordering on optional columns. */
import { inIdOrder, sortIdsByVnd } from '@/modules/scholarship/infrastructure/repositories/vnd-sort'

import type { ExchangeRateProvider } from '@/modules/scholarship/application/ports/exchange-rate-provider.port'
import type {
  ScholarshipRepository,
  ScholarshipSearchCriteria,
} from '@/modules/scholarship/application/ports/scholarship.repository.port'
import type { DegreeLevel } from '@/modules/scholarship/domain/enums/degree-level.enum'
import type { Scholarship, ScholarshipDraft } from '@/modules/scholarship/domain/models/scholarship'
import type { Scholarship as ScholarshipRow } from '@workspace/database'

const NULLABLE_SORT_FIELDS: ReadonlySet<string> = new Set(['deadline'])

/** Keeps a slug unique when another source page already owns it. */
function sourceScopedSlug(slug: string, sourceUrl: string): string {
  return `${slug}-${createHash('sha256').update(sourceUrl).digest('hex').slice(0, 6)}`
}

function toStipendByDegree(value: Prisma.JsonValue): Partial<Record<DegreeLevel, number>> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return {}
  const stipends: Partial<Record<DegreeLevel, number>> = {}
  for (const [level, amount] of Object.entries(value)) {
    if (typeof amount === 'number') stipends[level as DegreeLevel] = amount
  }
  return stipends
}

@Injectable()
export class ScholarshipRepositoryImpl implements ScholarshipRepository {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(EXCHANGE_RATE_PROVIDER) private readonly exchangeRates: ExchangeRateProvider,
  ) {}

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
      AND: [
        ...eligibilityWhere(criteria),
        ...(criteria.minAllowedAge === undefined
          ? []
          : [{ OR: [{ maxAge: null }, { maxAge: { gte: criteria.minAllowedAge } }] }]),
        // A scholarship open to every field matches any field filter
        ...(criteria.fieldsOfStudy?.length
          ? [
              {
                OR: [
                  { fieldsOfStudy: { isEmpty: true } },
                  { fieldsOfStudy: { hasSome: criteria.fieldsOfStudy } },
                ],
              },
            ]
          : []),
      ],
    }

    if (criteria.sortBy === 'monthlyStipendAmount') {
      const [candidates, rates] = await Promise.all([
        this.prisma.scholarship.findMany({
          where,
          select: { id: true, monthlyStipendAmount: true, currency: true },
        }),
        this.exchangeRates.getRates(),
      ])
      const ids = sortIdsByVnd(
        candidates.map((row) => ({
          id: row.id,
          amount: row.monthlyStipendAmount?.toNumber() ?? null,
          currency: row.currency,
        })),
        rates,
        criteria.sortOrder,
      )
      const start = (criteria.page - 1) * criteria.pageSize
      const pageIds = ids.slice(start, start + criteria.pageSize)
      const pageRows = await this.prisma.scholarship.findMany({ where: { id: { in: pageIds } } })
      return { data: inIdOrder(pageIds, pageRows).map((row) => toDomain(row)), total: ids.length }
    }

    const [rows, total] = await Promise.all([
      this.prisma.scholarship.findMany({
        where,
        orderBy: [
          NULLABLE_SORT_FIELDS.has(criteria.sortBy)
            ? { [criteria.sortBy]: { sort: criteria.sortOrder, nulls: 'last' } }
            : { [criteria.sortBy]: criteria.sortOrder },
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
      const scoped = new Map(
        drafts.map(({ draft }) => [draft.slug, sourceScopedSlug(draft.slug, sourceUrl)]),
      )
      const existing = await tx.scholarship.findMany({
        where: { slug: { in: [...scoped.keys(), ...scoped.values()] } },
        select: { slug: true, sourceUrl: true },
      })
      // Keep the scoped slug once this source has it, so the record stays
      // stable even after the other source drops its copy.
      const useScoped = new Set(
        existing.map((row) => (row.sourceUrl === sourceUrl ? row.slug : scoped.get(row.slug))),
      )
      const owned = drafts.map(({ draft, programIds }) => {
        const scopedSlug = scoped.get(draft.slug)!
        return {
          programIds,
          data: toRow(useScoped.has(scopedSlug) ? { ...draft, slug: scopedSlug } : draft),
        }
      })

      await tx.scholarship.deleteMany({
        where: { sourceUrl, slug: { notIn: owned.map(({ data }) => data.slug) } },
      })
      for (const { data, programIds } of owned) {
        const { id } = await tx.scholarship.upsert({
          where: { slug: data.slug },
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
  const { coverage, eligibility, applicationGuide, ...rest } = draft
  return {
    ...rest,
    applicationGuide: applicationGuide
      ? (applicationGuide as unknown as Prisma.InputJsonValue)
      : Prisma.JsonNull,
    ...coverage,
    minGpa: eligibility.minGpa,
    gpaScale: eligibility.gpaScale,
    minIelts: eligibility.minIelts,
    minToefl: eligibility.minToefl,
    minWorkExpYears: eligibility.minWorkExpYears,
    valuesWorkExperience: eligibility.valuesWorkExperience,
    maxAge: eligibility.maxAge,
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
    fieldsOfStudy: row.fieldsOfStudy,
    applicationGuide: parseApplicationGuide(row.applicationGuide),
    coverage: {
      coversTuition: row.coversTuition,
      tuitionCoveragePercent: row.tuitionCoveragePercent.toNumber(),
      annualTuitionWaiverCap: row.annualTuitionWaiverCap?.toNumber() ?? null,
      coversAccommodation: row.coversAccommodation,
      monthlyStipendAmount: row.monthlyStipendAmount?.toNumber() ?? null,
      monthlyStipendByDegree: toStipendByDegree(row.monthlyStipendByDegree),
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
