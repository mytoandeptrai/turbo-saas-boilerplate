import {
  CriterionResult,
  MatchVerdict,
} from '@/modules/visa-pathways/domain/enums/match-verdict.enum'
import { VisaPathwayStatus } from '@/modules/visa-pathways/domain/enums/visa-pathway-status.enum'
import { evaluateEducation } from '@/modules/visa-pathways/domain/services/education-requirement'
import { LanguageLevel } from '@/modules/visa-pathways/domain/value-objects/language-level.vo'

import type { EducationLevel } from '@/modules/visa-pathways/domain/enums/education-level.enum'
import type { VisaPathway } from '@/modules/visa-pathways/domain/models/visa-pathway'

export interface ApplicantProfile {
  age?: number
  educationLevel?: EducationLevel
  ielts?: number
  pte?: number
  availableFundsVnd?: number
}

export interface CriteriaResults {
  age: CriterionResult
  education: CriterionResult
  english: CriterionResult
  funds: CriterionResult
}

export interface VisaAssessment {
  verdict: MatchVerdict
  criteria: CriteriaResults
  /** VND still missing to reach the proof of funds; 0 when covered or unknown */
  fundsShortfallVnd: number
  /** Years before the applicant passes the upper age limit, when there is one */
  yearsLeft: number | null
  /** Plain-language caveats: ballot odds, closed quota, criteria to verify */
  notes: string[]
}

export function hasProfile(profile: ApplicantProfile): boolean {
  return Object.values(profile).some((value) => value !== undefined)
}

function evaluateFunds(pathway: VisaPathway, available: number | undefined): CriterionResult {
  const required = pathway.financialProofMinVnd
  if (required <= 0) return CriterionResult.MET
  if (available === undefined) return CriterionResult.UNKNOWN
  if (available >= required) return CriterionResult.MET
  // Own funds are short, but the authority accepts something else in their place
  return pathway.financialProofAlternative ? CriterionResult.UNKNOWN : CriterionResult.NOT_MET
}

function availabilityNote(pathway: VisaPathway): string | null {
  const quota = pathway.quotaPerYear
  switch (pathway.status) {
    case VisaPathwayStatus.BALLOT_SYSTEM: {
      return quota === null
        ? 'Places are drawn by random ballot: meeting the criteria does not guarantee a visa.'
        : `Only ${quota} places a year, drawn by random ballot: meeting the criteria does not guarantee a visa.`
    }
    case VisaPathwayStatus.CLOSED: {
      return quota === null
        ? 'Applications are closed for now.'
        : `The yearly quota of ${quota} places is filled or applications are closed for now.`
    }
    case VisaPathwayStatus.UPCOMING: {
      return 'Applications have not opened yet.'
    }
    default: {
      return quota === null ? null : `Limited to ${quota} places a year.`
    }
  }
}

const UNKNOWN_NOTES: Record<keyof CriteriaResults, string> = {
  age: 'Age limit could not be checked: enter your age.',
  education: 'Check the education requirement against the official page.',
  english: 'Check the English requirement against the official page.',
  funds: 'Proof of funds could not be checked: enter your available funds.',
}

function failureNotes(pathway: VisaPathway, criteria: CriteriaResults): string[] {
  const notes: string[] = []
  const { min, max } = pathway.ageRange
  if (criteria.age === CriterionResult.NOT_MET) {
    const limits = [min !== null && `at least ${min}`, max !== null && `at most ${max}`]
    notes.push(
      `Your age is outside the limit: you must be ${limits.filter(Boolean).join(' and ')}.`,
    )
  }
  if (criteria.education === CriterionResult.NOT_MET) {
    notes.push(`Your education is below the requirement: ${pathway.educationMin}.`)
  }
  if (criteria.english === CriterionResult.NOT_MET) {
    notes.push(`Your English score is below the requirement: ${pathway.englishRequirement}.`)
  }
  return notes
}

function verdictFor(criteria: CriteriaResults, status: VisaPathwayStatus): MatchVerdict {
  const results = Object.values(criteria)
  if (results.includes(CriterionResult.NOT_MET)) return MatchVerdict.NOT_ELIGIBLE
  if (results.includes(CriterionResult.UNKNOWN)) return MatchVerdict.NEEDS_REVIEW
  if (status === VisaPathwayStatus.BALLOT_SYSTEM) return MatchVerdict.ELIGIBLE_BALLOT
  if (status === VisaPathwayStatus.OPEN) return MatchVerdict.ELIGIBLE
  return MatchVerdict.ELIGIBLE_NOT_OPEN
}

/** Judges an applicant against a pathway's strict criteria, quota and ballot status. */
export function assessPathway(pathway: VisaPathway, profile: ApplicantProfile): VisaAssessment {
  const criteria: CriteriaResults = {
    age: pathway.ageRange.evaluate(profile.age),
    education: evaluateEducation(pathway.educationMin, profile.educationLevel),
    english: LanguageLevel.fromRequirement(pathway.englishRequirement).evaluate(profile),
    funds: evaluateFunds(pathway, profile.availableFundsVnd),
  }

  const notes = failureNotes(pathway, criteria)
  const availability = availabilityNote(pathway)
  if (availability) notes.push(availability)
  const fundsShortfallVnd =
    profile.availableFundsVnd === undefined
      ? 0
      : Math.max(0, pathway.financialProofMinVnd - profile.availableFundsVnd)
  for (const key of Object.keys(criteria) as (keyof CriteriaResults)[]) {
    if (criteria[key] !== CriterionResult.UNKNOWN) continue
    notes.push(
      key === 'funds' && fundsShortfallVnd > 0
        ? `Your own funds are short, but this is accepted instead: ${pathway.financialProofAlternative}.`
        : UNKNOWN_NOTES[key],
    )
  }

  return {
    verdict: verdictFor(criteria, pathway.status),
    criteria,
    fundsShortfallVnd,
    yearsLeft: profile.age === undefined ? null : pathway.ageRange.yearsLeft(profile.age),
    notes,
  }
}
