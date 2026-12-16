import { Inject, Injectable, NotFoundException } from '@nestjs/common'

import { VISA_PATHWAY_REPOSITORY } from '@/modules/visa-pathways/application/ports/visa-pathway.repository.port'
import { MatchVerdict } from '@/modules/visa-pathways/domain/enums/match-verdict.enum'
import {
  assessPathway,
  hasProfile,
} from '@/modules/visa-pathways/domain/services/visa-pathway-matcher'
import { ErrorCode } from '@/shared-kernel/infrastructure/enums/error-code'

import type { VisaPathwayRepository } from '@/modules/visa-pathways/application/ports/visa-pathway.repository.port'
import type { VisaCategory } from '@/modules/visa-pathways/domain/enums/visa-category.enum'
import type { VisaPathway } from '@/modules/visa-pathways/domain/models/visa-pathway'
import type {
  ApplicantProfile,
  VisaAssessment,
} from '@/modules/visa-pathways/domain/services/visa-pathway-matcher'

export interface SearchVisaPathwaysInput extends ApplicantProfile {
  countries?: string[]
  categories?: VisaCategory[]
  page?: number
  pageSize?: number
}

export interface VisaPathwayItem {
  pathway: VisaPathway
  /** Null when no applicant detail was supplied */
  assessment: VisaAssessment | null
}

export function toProfile(input: ApplicantProfile): ApplicantProfile {
  return {
    age: input.age,
    educationLevel: input.educationLevel,
    ielts: input.ielts,
    pte: input.pte,
    availableFundsVnd: input.availableFundsVnd,
  }
}

/**
 * Public search. Education and English requirements are official free text,
 * so the applicant filters are judged in the domain rather than in SQL; the
 * catalogue is a few dozen rows.
 */
const UUID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

@Injectable()
export class SearchVisaPathwaysUseCase {
  constructor(
    @Inject(VISA_PATHWAY_REPOSITORY) private readonly repository: VisaPathwayRepository,
  ) {}

  async execute(
    input: SearchVisaPathwaysInput,
  ): Promise<{ data: VisaPathwayItem[]; total: number }> {
    const profile = toProfile(input)
    const pathways = await this.repository.findAll({
      countries: input.countries,
      categories: input.categories,
    })

    const items: VisaPathwayItem[] = hasProfile(profile)
      ? pathways
          .map((pathway) => ({ pathway, assessment: assessPathway(pathway, profile) }))
          .filter(({ assessment }) => assessment.verdict !== MatchVerdict.NOT_ELIGIBLE)
      : pathways.map((pathway) => ({ pathway, assessment: null }))

    const page = input.page ?? 1
    const pageSize = input.pageSize ?? 20
    const start = (page - 1) * pageSize
    return { data: items.slice(start, start + pageSize), total: items.length }
  }

  /** Looks a pathway up by its UUID or by its slug. */
  async findById(id: string, profile: ApplicantProfile = {}): Promise<VisaPathwayItem> {
    const pathway = UUID_PATTERN.test(id)
      ? await this.repository.findById(id)
      : await this.repository.findBySlug(id)
    if (!pathway) {
      throw new NotFoundException({
        code: ErrorCode.VISA_PATHWAY_NOT_FOUND,
        message: `Visa pathway ${id} not found`,
      })
    }
    const applicant = toProfile(profile)
    return {
      pathway,
      assessment: hasProfile(applicant) ? assessPathway(pathway, applicant) : null,
    }
  }
}
