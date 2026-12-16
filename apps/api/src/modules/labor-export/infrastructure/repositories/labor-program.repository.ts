import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/app/database/prisma.service'

import type {
  LaborProgramFilter,
  LaborProgramRepository,
} from '@/modules/labor-export/application/ports/labor-repositories.port'
import type {
  LaborProgram,
  LaborProgramDraft,
} from '@/modules/labor-export/domain/models/labor-program'
import type { LaborProgram as LaborProgramRow } from '@workspace/database'

function toDomain({ createdAt: _createdAt, ...program }: LaborProgramRow): LaborProgram {
  return program
}

@Injectable()
export class LaborProgramRepositoryImpl implements LaborProgramRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filter: LaborProgramFilter): Promise<LaborProgram[]> {
    const rows = await this.prisma.laborProgram.findMany({
      where: {
        ...(filter.countries?.length && { country: { in: filter.countries } }),
        ...(filter.programType && { programType: filter.programType }),
      },
      orderBy: [{ country: 'asc' }, { programType: 'asc' }, { name: 'asc' }],
    })
    return rows.map((row) => toDomain(row))
  }

  async findBySlug(slug: string): Promise<LaborProgram | null> {
    const row = await this.prisma.laborProgram.findUnique({ where: { slug } })
    return row ? toDomain(row) : null
  }

  async upsert(draft: LaborProgramDraft): Promise<void> {
    const { slug, country, name, programType, sourceUrl, sourceType } = draft
    const identity = { country, name, programType, sourceUrl, sourceType }
    // A value the page did not state keeps what is already stored
    const values = {
      ...(draft.industries.length > 0 && { industries: draft.industries }),
      ...(draft.minAge !== null && { minAge: draft.minAge }),
      ...(draft.maxAge !== null && { maxAge: draft.maxAge }),
      ...(draft.educationMin !== null && { educationMin: draft.educationMin }),
      ...(draft.languageRequirement !== null && {
        languageRequirement: draft.languageRequirement,
      }),
      ...(draft.salary !== null && { salary: draft.salary }),
      ...(draft.cost !== null && { cost: draft.cost }),
      ...(draft.contractDuration !== null && { contractDuration: draft.contractDuration }),
      ...(draft.operator !== null && { operator: draft.operator }),
      ...(draft.summaryMd !== null && { summaryMd: draft.summaryMd }),
      ...(draft.steps.length > 0 && { steps: draft.steps }),
      lastCrawledAt: new Date(),
    }
    await this.prisma.laborProgram.upsert({
      where: { slug },
      create: { slug, ...identity, ...values },
      update: { ...identity, ...values },
    })
  }
}
