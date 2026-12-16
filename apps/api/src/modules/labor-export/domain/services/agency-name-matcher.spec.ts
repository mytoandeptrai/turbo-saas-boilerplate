import { describe, expect, it } from 'vitest'

import {
  agencyNameKey,
  matchAgency,
} from '@/modules/labor-export/domain/services/agency-name-matcher'

import type { LaborAgency } from '@/modules/labor-export/domain/models/labor-agency'

const agency = (name: string, status: LaborAgency['status'], registryNumber: string) =>
  ({ name, status, registryNumber }) as LaborAgency

const registry = [
  agency('GMS HA NOI JOINT STOCK COMPANY (GMS HANOI)', 'LISTED', 'VNM000558'),
  agency('Chau Hung Joint Stock Company (CHAU HUNG JSC)', 'REMOVED', 'VNM000002'),
  agency('Chau Hung Joint Stock Company', 'LISTED', 'VNM000700'),
  agency('TMS HUMAN RESOURCE JOINT STOCK COMPANY', 'REMOVED', 'VNM000239'),
]

describe('agencyNameKey', () => {
  it('drops accents, punctuation and legal forms', () => {
    expect(agencyNameKey('Công ty Cổ phần GMS Hà Nội')).toBe('gms ha noi')
    expect(agencyNameKey('GMS HANOI., JSC')).toBe('gms hanoi')
  })
})

describe('matchAgency', () => {
  it('matches the full name or the abbreviation in brackets', () => {
    expect(matchAgency('Công ty CP GMS Hà Nội', registry)).toMatchObject({
      check: 'LISTED',
      agency: { registryNumber: 'VNM000558' },
    })
    expect(matchAgency('GMS HANOI', registry).check).toBe('LISTED')
  })

  it('reports a removed organisation', () => {
    expect(matchAgency('TMS Human Resource JSC', registry).check).toBe('REMOVED')
  })

  it('prefers a current approval over an earlier removal', () => {
    expect(matchAgency('Chau Hung JSC', registry).agency?.registryNumber).toBe('VNM000700')
  })

  it('does not match on a shared word', () => {
    expect(matchAgency('GMS Sài Gòn', registry)).toEqual({ check: 'NOT_FOUND', agency: null })
  })

  it('cannot check without a name or a registry for the country', () => {
    expect(matchAgency(null, registry).check).toBe('UNAVAILABLE')
    expect(matchAgency('GMS HANOI', []).check).toBe('UNAVAILABLE')
    expect(matchAgency('Công ty TNHH', registry).check).toBe('UNAVAILABLE')
  })
})
