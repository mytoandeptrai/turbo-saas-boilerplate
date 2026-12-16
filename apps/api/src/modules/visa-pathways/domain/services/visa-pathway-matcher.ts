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
  if (required <= 0) {
    // No amount to compare, but the authority still asks for evidence
    return pathway.financialProofAlternative ? CriterionResult.UNKNOWN : CriterionResult.MET
  }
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
        ? 'Suất được bốc thăm ngẫu nhiên: đủ điều kiện không có nghĩa là chắc chắn có visa.'
        : `Chỉ ${quota} suất mỗi năm, bốc thăm ngẫu nhiên: đủ điều kiện không có nghĩa là chắc chắn có visa.`
    }
    case VisaPathwayStatus.CLOSED: {
      return quota === null
        ? 'Hiện đã ngừng nhận hồ sơ.'
        : `Hạn ngạch ${quota} suất mỗi năm đã hết hoặc hiện đã ngừng nhận hồ sơ.`
    }
    case VisaPathwayStatus.UPCOMING: {
      return 'Chưa mở nhận hồ sơ.'
    }
    default: {
      return quota === null ? null : `Giới hạn ${quota} suất mỗi năm.`
    }
  }
}

const UNKNOWN_NOTES: Record<keyof CriteriaResults, string> = {
  age: 'Chưa kiểm tra được giới hạn tuổi: hãy nhập tuổi của bạn.',
  education: 'Hãy đối chiếu yêu cầu học vấn với trang chính thức.',
  english: 'Hãy đối chiếu yêu cầu tiếng Anh với trang chính thức.',
  funds: 'Chưa kiểm tra được chứng minh tài chính: hãy nhập số tiền bạn có.',
}

function fundsReviewNote(pathway: VisaPathway, shortfallVnd: number): string {
  const alternative = pathway.financialProofAlternative
  if (!alternative) return UNKNOWN_NOTES.funds
  if (pathway.financialProofMinVnd <= 0) {
    return `Không nêu mức tiền cố định, nhưng cần chứng minh tài chính bằng: ${alternative}. Hãy kiểm tra trên trang chính thức.`
  }
  return shortfallVnd > 0
    ? `Tiền của bạn chưa đủ, nhưng có thể thay bằng: ${alternative}. Hãy kiểm tra trên trang chính thức.`
    : UNKNOWN_NOTES.funds
}

function failureNotes(pathway: VisaPathway, criteria: CriteriaResults): string[] {
  const notes: string[] = []
  const { min, max } = pathway.ageRange
  if (criteria.age === CriterionResult.NOT_MET) {
    const limits = [min !== null && `từ ${min} tuổi`, max !== null && `không quá ${max} tuổi`]
    notes.push(`Tuổi của bạn nằm ngoài giới hạn: phải ${limits.filter(Boolean).join(' và ')}.`)
  }
  if (criteria.education === CriterionResult.NOT_MET) {
    notes.push(`Học vấn của bạn thấp hơn yêu cầu: ${pathway.educationMin}.`)
  }
  if (criteria.english === CriterionResult.NOT_MET) {
    notes.push(`Điểm tiếng Anh của bạn thấp hơn yêu cầu: ${pathway.englishRequirement}.`)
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
    notes.push(key === 'funds' ? fundsReviewNote(pathway, fundsShortfallVnd) : UNKNOWN_NOTES[key])
  }

  return {
    verdict: verdictFor(criteria, pathway.status),
    criteria,
    fundsShortfallVnd,
    yearsLeft: profile.age === undefined ? null : pathway.ageRange.yearsLeft(profile.age),
    notes,
  }
}
