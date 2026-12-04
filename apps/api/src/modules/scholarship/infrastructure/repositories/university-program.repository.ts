import { Inject, Injectable } from '@nestjs/common'

import { PrismaService } from '@/app/database/prisma.service'
import { EXCHANGE_RATE_PROVIDER } from '@/modules/scholarship/application/ports/exchange-rate-provider.port'
import {
  eligibilityWhere,
  toEligibility,
} from '@/modules/scholarship/infrastructure/repositories/eligibility.mapper'
import { inIdOrder, sortIdsByVnd } from '@/modules/scholarship/infrastructure/repositories/vnd-sort'

import type { ExchangeRateProvider } from '@/modules/scholarship/application/ports/exchange-rate-provider.port'
import type {
  ProgramSearchCriteria,
  UniversityProgramRepository,
} from '@/modules/scholarship/application/ports/university-program.repository.port'
import type { DegreeLevel } from '@/modules/scholarship/domain/enums/degree-level.enum'
import type { FieldOfStudy } from '@/modules/scholarship/domain/enums/field-of-study.enum'
import type { UniversityProgram } from '@/modules/scholarship/domain/models/university-program'
import type { Prisma, UniversityProgram as UniversityProgramRow } from '@workspace/database'

@Injectable()
export class UniversityProgramRepositoryImpl implements UniversityProgramRepository {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(EXCHANGE_RATE_PROVIDER) private readonly exchangeRates: ExchangeRateProvider,
  ) {}

  async search(
    criteria: ProgramSearchCriteria,
  ): Promise<{ data: UniversityProgram[]; total: number }> {
    const where: Prisma.UniversityProgramWhereInput = {
      ...(criteria.q && {
        OR: [
          { universityName: { contains: criteria.q, mode: 'insensitive' } },
          { programName: { contains: criteria.q, mode: 'insensitive' } },
          { city: { contains: criteria.q, mode: 'insensitive' } },
        ],
      }),
      ...(criteria.countryCodes?.length && { countryCode: { in: criteria.countryCodes } }),
      ...(criteria.degreeLevels?.length && { degreeLevel: { in: criteria.degreeLevels } }),
      ...(criteria.fieldsOfStudy?.length && { fieldOfStudy: { in: criteria.fieldsOfStudy } }),
      AND: eligibilityWhere(criteria),
    }

    if (criteria.sortBy === 'annualTuition') {
      const [candidates, rates] = await Promise.all([
        this.prisma.universityProgram.findMany({
          where,
          select: { id: true, annualTuition: true, tuitionCurrency: true },
        }),
        this.exchangeRates.getRates(),
      ])
      const ids = sortIdsByVnd(
        candidates.map((row) => ({
          id: row.id,
          amount: row.annualTuition.toNumber(),
          currency: row.tuitionCurrency,
        })),
        rates,
        criteria.sortOrder,
      )
      const start = (criteria.page - 1) * criteria.pageSize
      const pageIds = ids.slice(start, start + criteria.pageSize)
      const pageRows = await this.prisma.universityProgram.findMany({
        where: { id: { in: pageIds } },
      })
      return { data: inIdOrder(pageIds, pageRows).map((row) => toDomain(row)), total: ids.length }
    }

    const [rows, total] = await Promise.all([
      this.prisma.universityProgram.findMany({
        where,
        orderBy: [{ [criteria.sortBy]: criteria.sortOrder }, { id: 'asc' }],
        skip: (criteria.page - 1) * criteria.pageSize,
        take: criteria.pageSize,
      }),
      this.prisma.universityProgram.count({ where }),
    ])

    return { data: rows.map((row) => toDomain(row)), total }
  }

  async findById(id: string): Promise<UniversityProgram | null> {
    const row = await this.prisma.universityProgram.findUnique({ where: { id } })
    return row ? toDomain(row) : null
  }

  async findByScholarshipId(scholarshipId: string): Promise<UniversityProgram[]> {
    const rows = await this.prisma.universityProgram.findMany({
      where: { scholarships: { some: { scholarshipId } } },
      orderBy: [{ universityName: 'asc' }, { programName: 'asc' }],
    })
    return rows.map((row) => toDomain(row))
  }

  async findIdsByCountryAndDegrees(
    countryCode: string,
    degreeLevels: DegreeLevel[],
    fieldsOfStudy: FieldOfStudy[],
  ): Promise<string[]> {
    const rows = await this.prisma.universityProgram.findMany({
      where: {
        countryCode,
        ...(degreeLevels.length > 0 && { degreeLevel: { in: degreeLevels } }),
        ...(fieldsOfStudy.length > 0 && { fieldOfStudy: { in: fieldsOfStudy } }),
      },
      select: { id: true },
    })
    return rows.map((row) => row.id)
  }
}

function toDomain(row: UniversityProgramRow): UniversityProgram {
  return {
    id: row.id,
    slug: row.slug,
    universityName: row.universityName,
    countryCode: row.countryCode,
    city: row.city,
    programName: row.programName,
    degreeLevel: row.degreeLevel,
    fieldOfStudy: row.fieldOfStudy,
    durationMonths: row.durationMonths,
    annualTuition: row.annualTuition.toNumber(),
    tuitionCurrency: row.tuitionCurrency,
    estimatedAnnualLivingCost: row.estimatedAnnualLivingCost.toNumber(),
    livingCostCurrency: row.livingCostCurrency,
    eligibility: toEligibility(row),
  }
}
