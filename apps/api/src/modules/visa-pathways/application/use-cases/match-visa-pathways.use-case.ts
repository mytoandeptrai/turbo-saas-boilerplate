import { Inject, Injectable } from '@nestjs/common'

import { VISA_PATHWAY_REPOSITORY } from '@/modules/visa-pathways/application/ports/visa-pathway.repository.port'
import { toProfile } from '@/modules/visa-pathways/application/use-cases/search-visa-pathways.use-case'
import { MATCH_VERDICT_ORDER } from '@/modules/visa-pathways/domain/enums/match-verdict.enum'
import { assessPathway } from '@/modules/visa-pathways/domain/services/visa-pathway-matcher'

import type { VisaPathwayRepository } from '@/modules/visa-pathways/application/ports/visa-pathway.repository.port'
import type { VisaPathway } from '@/modules/visa-pathways/domain/models/visa-pathway'
import type {
  ApplicantProfile,
  VisaAssessment,
} from '@/modules/visa-pathways/domain/services/visa-pathway-matcher'

export interface MatchVisaPathwaysInput extends ApplicantProfile {
  targetCountries?: string[]
}

export interface VisaPathwayMatch {
  pathway: VisaPathway
  assessment: VisaAssessment
}

/**
 * Judges a profile against every pathway's strict criteria, quota and ballot
 * status. Pathways the applicant fails are kept, with the reason, so the
 * result shows what is out of reach and why. Best verdict first.
 */
@Injectable()
export class MatchVisaPathwaysUseCase {
  constructor(
    @Inject(VISA_PATHWAY_REPOSITORY) private readonly repository: VisaPathwayRepository,
  ) {}

  async execute(input: MatchVisaPathwaysInput): Promise<VisaPathwayMatch[]> {
    const profile = toProfile(input)
    const pathways = await this.repository.findAll({ countries: input.targetCountries })
    return pathways
      .map((pathway) => ({ pathway, assessment: assessPathway(pathway, profile) }))
      .toSorted(
        (a, b) =>
          MATCH_VERDICT_ORDER.indexOf(a.assessment.verdict) -
          MATCH_VERDICT_ORDER.indexOf(b.assessment.verdict),
      )
  }
}
