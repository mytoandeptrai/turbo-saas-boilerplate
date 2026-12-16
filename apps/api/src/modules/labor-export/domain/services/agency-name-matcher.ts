import { AgencyCheck } from '@/modules/labor-export/domain/enums/labor.enums'

import type { LaborAgency } from '@/modules/labor-export/domain/models/labor-agency'

const LEGAL_FORMS =
  /\b(cong ty|ctcp|co phan|cp|tnhh|trach nhiem huu han|joint stock|company|limited|corporation|corp|group|jsc|ltd|co|inc)\b/g

/** Lower-case ASCII words of a company name, without legal forms. */
export function agencyNameKey(name: string): string {
  return name
    .normalize('NFKD')
    .replaceAll(/[\u0300-\u036F]/g, '')
    .replaceAll(/[đĐ]/g, 'd')
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, ' ')
    .replaceAll(LEGAL_FORMS, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
}

/** Registry names read "Full Name (ABBREVIATION)"; either part identifies the organisation. */
function registryKeys(name: string): string[] {
  const abbreviation = /\(([^)]+)\)\s*$/.exec(name)?.[1]
  const full = name.replace(/\([^)]*\)\s*$/, '')
  return [full, abbreviation ?? '']
    .map((part) => agencyNameKey(part))
    .filter((key) => key.length > 2)
}

export interface AgencyMatch {
  check: AgencyCheck
  agency: LaborAgency | null
}

/**
 * Looks a sending organisation up among the registry entries of the order's
 * country. Names are matched on their distinctive words, so a miss means
 * "not found under this name", never "unlicensed".
 */
export function matchAgency(agencyName: string | null, registry: LaborAgency[]): AgencyMatch {
  if (!agencyName || registry.length === 0) return { check: AgencyCheck.UNAVAILABLE, agency: null }
  const wanted = agencyNameKey(agencyName)
  if (wanted.length <= 2) return { check: AgencyCheck.UNAVAILABLE, agency: null }

  const matches = registry.filter((entry) => registryKeys(entry.name).includes(wanted))
  // An organisation can be re-approved under a new number after a removal
  const agency = matches.find((entry) => entry.status === 'LISTED') ?? matches[0]
  if (!agency) return { check: AgencyCheck.NOT_FOUND, agency: null }
  return {
    check: agency.status === 'LISTED' ? AgencyCheck.LISTED : AgencyCheck.REMOVED,
    agency,
  }
}
