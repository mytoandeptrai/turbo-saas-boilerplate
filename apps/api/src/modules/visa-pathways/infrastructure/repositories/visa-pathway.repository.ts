import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/app/database/prisma.service'
import { visaPathwaySlug } from '@/modules/visa-pathways/domain/services/visa-pathway-slug'
import { AgeRange } from '@/modules/visa-pathways/domain/value-objects/age-range.vo'
import { parseVisaGuide } from '@/modules/visa-pathways/infrastructure/repositories/visa-guide.schema'

import type {
  VisaPathwayFilter,
  VisaPathwayRepository,
} from '@/modules/visa-pathways/application/ports/visa-pathway.repository.port'
import type {
  FinancialProof,
  VisaPathway,
  VisaPathwayDraft,
} from '@/modules/visa-pathways/domain/models/visa-pathway'
import type { Prisma, VisaPathway as VisaPathwayRow } from '@workspace/database'

interface Metadata {
  financialProof?: FinancialProof
  financialProofAlternative?: string
  processingSteps?: string[]
  [key: string]: unknown
}

function toMetadata(value: Prisma.JsonValue): Metadata {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Metadata)
    : {}
}

function toDomain(row: VisaPathwayRow): VisaPathway {
  const metadata = toMetadata(row.rawMetadata)
  const proof = metadata.financialProof
  const steps = metadata.processingSteps
  return {
    id: row.id,
    slug: visaPathwaySlug(row.country, row.visaSubclass),
    country: row.country,
    visaSubclass: row.visaSubclass,
    category: row.category,
    ageRange: AgeRange.create(row.minAge, row.maxAge),
    educationMin: row.educationMin,
    englishRequirement: row.englishRequirement,
    financialProofMinVnd: row.financialProofMinVnd.toNumber(),
    financialProof:
      typeof proof?.amount === 'number' && typeof proof.currency === 'string' ? proof : null,
    financialProofAlternative:
      typeof metadata.financialProofAlternative === 'string'
        ? metadata.financialProofAlternative
        : null,
    quotaPerYear: row.quotaPerYear,
    status: row.status,
    officialUrl: row.officialUrl,
    summaryMd: row.summaryMd,
    processingSteps: Array.isArray(steps) ? steps.filter((step) => typeof step === 'string') : [],
    guide: parseVisaGuide(metadata.guide),
    updatedAt: row.updatedAt,
  }
}

@Injectable()
export class VisaPathwayRepositoryImpl implements VisaPathwayRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filter: VisaPathwayFilter): Promise<VisaPathway[]> {
    const rows = await this.prisma.visaPathway.findMany({
      where: {
        ...(filter.countries?.length && { country: { in: filter.countries } }),
        ...(filter.categories?.length && { category: { in: filter.categories } }),
      },
      orderBy: [{ country: 'asc' }, { visaSubclass: 'asc' }],
    })
    return rows.map((row) => toDomain(row))
  }

  async findById(id: string): Promise<VisaPathway | null> {
    const row = await this.prisma.visaPathway.findUnique({ where: { id } })
    return row ? toDomain(row) : null
  }

  async findBySlug(slug: string): Promise<VisaPathway | null> {
    // The slug is derived, not stored, and the table holds a few dozen rows
    const rows = await this.prisma.visaPathway.findMany()
    const row = rows.find(
      (candidate) => visaPathwaySlug(candidate.country, candidate.visaSubclass) === slug,
    )
    return row ? toDomain(row) : null
  }

  async upsert(draft: VisaPathwayDraft): Promise<void> {
    const identity = { country: draft.country, visaSubclass: draft.visaSubclass }
    const existing = await this.prisma.visaPathway.findUnique({
      where: { country_visaSubclass: identity },
      select: { rawMetadata: true, minAge: true, maxAge: true },
    })
    // Reject limits the domain cannot load, counting the bounds the crawl leaves untouched
    AgeRange.create(draft.minAge ?? existing?.minAge, draft.maxAge ?? existing?.maxAge)
    const stored = existing ? toMetadata(existing.rawMetadata) : {}
    // A hand-written summary carries the caveats an official page leaves out,
    // so a crawl stores its own summary beside it instead of replacing it.
    const curated = stored.source === 'seed'
    const rawMetadata: Prisma.InputJsonObject = {
      ...(stored as Prisma.InputJsonObject),
      ...(draft.financialProof && { financialProof: { ...draft.financialProof } }),
      ...(draft.financialProofAlternative !== null && {
        financialProofAlternative: draft.financialProofAlternative,
      }),
      ...(draft.processingSteps.length > 0 && { processingSteps: draft.processingSteps }),
      ...(curated && draft.summaryMd !== null && { crawledSummaryMd: draft.summaryMd }),
      source: curated ? 'seed' : 'crawler',
      lastCrawledAt: new Date().toISOString(),
    }

    // A value the page did not state keeps what is already stored
    const values = {
      ...(draft.minAge !== null && { minAge: draft.minAge }),
      ...(draft.maxAge !== null && { maxAge: draft.maxAge }),
      ...(draft.educationMin !== null && { educationMin: draft.educationMin }),
      ...(draft.englishRequirement !== null && { englishRequirement: draft.englishRequirement }),
      ...(draft.financialProofMinVnd !== null && {
        financialProofMinVnd: draft.financialProofMinVnd,
      }),
      ...(draft.quotaPerYear !== null && { quotaPerYear: draft.quotaPerYear }),
      ...(draft.status !== null && { status: draft.status }),
      ...(draft.summaryMd !== null && !curated && { summaryMd: draft.summaryMd }),
    }

    await this.prisma.visaPathway.upsert({
      where: { country_visaSubclass: identity },
      create: {
        // A page that states neither is stored as open with no proof of funds
        status: 'OPEN',
        financialProofMinVnd: 0,
        summaryMd: '',
        ...identity,
        ...values,
        category: draft.category,
        officialUrl: draft.officialUrl,
        rawMetadata,
      },
      update: { ...values, category: draft.category, officialUrl: draft.officialUrl, rawMetadata },
    })
  }
}
