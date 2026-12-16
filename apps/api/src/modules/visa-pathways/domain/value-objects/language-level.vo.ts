import { CriterionResult } from '@/modules/visa-pathways/domain/enums/match-verdict.enum'

export interface LanguageScores {
  ielts?: number
  pte?: number
}

const IELTS_PATTERN = /IELTS[^\d]{0,20}(\d(?:\.\d)?)/i
const OTHER_LANGUAGES = '(?:German|French|Spanish|Italian|Dutch|Japanese|Korean|Mandarin|Chinese)'
/** Another language offered with "or", which a test score cannot judge */
const ALTERNATIVE_LANGUAGE_PATTERN = new RegExp(
  String.raw`\bor\b[^.;]*\b${OTHER_LANGUAGES}\b|\b${OTHER_LANGUAGES}\b[^.;]*\bor\b`,
  'i',
)
const PTE_PATTERN = /PTE[^\d]{0,20}(\d{2})/i

/**
 * Language level value object
 *
 * English requirement of a visa as minimum IELTS / PTE Academic scores,
 * read from the official wording (e.g. "IELTS 4.5+ or PTE 30+"). Either
 * test satisfies the requirement.
 */
export class LanguageLevel {
  private constructor(
    readonly minIelts: number | null,
    readonly minPte: number | null,
    /** True when a requirement is stated but names no IELTS or PTE score */
    readonly unparsed: boolean,
    /** True when another language also satisfies the requirement */
    readonly hasAlternative = false,
  ) {}

  static fromRequirement(requirement: string | null | undefined): LanguageLevel {
    const text = requirement?.trim()
    if (!text) return new LanguageLevel(null, null, false)
    const ielts = IELTS_PATTERN.exec(text)?.[1]
    const pte = PTE_PATTERN.exec(text)?.[1]
    const minIelts = ielts === undefined ? null : Number(ielts)
    const minPte = pte === undefined ? null : Number(pte)
    return new LanguageLevel(
      minIelts,
      minPte,
      minIelts === null && minPte === null,
      ALTERNATIVE_LANGUAGE_PATTERN.test(text),
    )
  }

  get isRequired(): boolean {
    return this.unparsed || this.minIelts !== null || this.minPte !== null
  }

  evaluate(scores: LanguageScores): CriterionResult {
    if (!this.isRequired) return CriterionResult.MET
    if (this.unparsed) return CriterionResult.UNKNOWN

    const results: boolean[] = []
    if (this.minIelts !== null && scores.ielts !== undefined) {
      results.push(scores.ielts >= this.minIelts)
    }
    if (this.minPte !== null && scores.pte !== undefined) {
      results.push(scores.pte >= this.minPte)
    }
    if (results.includes(true)) return CriterionResult.MET
    // A score for the other test says nothing about the one the visa names
    return results.length > 0 && !this.hasAlternative
      ? CriterionResult.NOT_MET
      : CriterionResult.UNKNOWN
  }
}
