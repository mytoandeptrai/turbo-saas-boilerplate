'use client'

import { useMemo, useSyncExternalStore } from 'react'

import { DEGREE_LABELS, DESTINATION_CODES, FIELD_LABELS } from '@/features/scholarships/format'

import type { DegreeLevel, FieldOfStudy } from '@/features/scholarships/format'

export interface StudentProfile {
  gpa?: number
  gpaScale: 4 | 10
  ielts?: number
  toefl?: number
  workExpYears?: number
  age?: number
  /** What the student is looking for; applied as directory filters on request */
  countryCodes: string[]
  degreeLevels: DegreeLevel[]
  fieldsOfStudy: FieldOfStudy[]
}

const STORAGE_KEY = 'scholarships.student-profile'
const EMPTY_PROFILE: StudentProfile = {
  gpaScale: 4,
  countryCodes: [],
  degreeLevels: [],
  fieldsOfStudy: [],
}
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function known<TValue extends string>(value: unknown, allowed: readonly string[]): TValue[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is TValue => typeof item === 'string' && allowed.includes(item))
}

function parse(raw: string | null): StudentProfile {
  if (!raw) return EMPTY_PROFILE
  try {
    const value = JSON.parse(raw) as Partial<StudentProfile>
    return {
      gpa: typeof value.gpa === 'number' ? value.gpa : undefined,
      gpaScale: value.gpaScale === 10 ? 10 : 4,
      ielts: typeof value.ielts === 'number' ? value.ielts : undefined,
      toefl: typeof value.toefl === 'number' ? value.toefl : undefined,
      workExpYears: typeof value.workExpYears === 'number' ? value.workExpYears : undefined,
      age: typeof value.age === 'number' ? value.age : undefined,
      countryCodes: known(value.countryCodes, DESTINATION_CODES),
      degreeLevels: known(value.degreeLevels, Object.keys(DEGREE_LABELS)),
      fieldsOfStudy: known(value.fieldsOfStudy, Object.keys(FIELD_LABELS)),
    }
  } catch {
    return EMPTY_PROFILE
  }
}

/** The student's grades, language scores and work experience, kept in the browser so every scholarship view shares it. */
export function useStudentProfile() {
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(STORAGE_KEY),
    () => null,
  )
  const profile = useMemo(() => parse(raw), [raw])

  function setProfile(next: StudentProfile | null) {
    if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    else localStorage.removeItem(STORAGE_KEY)
    for (const listener of listeners) listener()
  }

  const query = {
    ...(profile.gpa !== undefined && { gpa: profile.gpa, gpaScale: profile.gpaScale }),
    ...(profile.ielts !== undefined && { ielts: profile.ielts }),
    ...(profile.toefl !== undefined && { toefl: profile.toefl }),
    ...(profile.workExpYears !== undefined && { workExpYears: profile.workExpYears }),
    ...(profile.age !== undefined && { age: profile.age }),
  }
  const hasProfile = Object.keys(query).length > 0
  const hasPreferences =
    profile.countryCodes.length > 0 ||
    profile.degreeLevels.length > 0 ||
    profile.fieldsOfStudy.length > 0

  return { profile, hasProfile, hasPreferences, query, setProfile }
}
