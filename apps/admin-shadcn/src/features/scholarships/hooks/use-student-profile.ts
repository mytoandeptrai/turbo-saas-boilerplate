'use client'

import { useMemo, useSyncExternalStore } from 'react'

export interface StudentProfile {
  gpa?: number
  gpaScale: 4 | 10
  ielts?: number
}

const STORAGE_KEY = 'scholarships.student-profile'
const EMPTY_PROFILE: StudentProfile = { gpaScale: 4 }
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function parse(raw: string | null): StudentProfile {
  if (!raw) return EMPTY_PROFILE
  try {
    const value = JSON.parse(raw) as Partial<StudentProfile>
    return {
      gpa: typeof value.gpa === 'number' ? value.gpa : undefined,
      gpaScale: value.gpaScale === 10 ? 10 : 4,
      ielts: typeof value.ielts === 'number' ? value.ielts : undefined,
    }
  } catch {
    return EMPTY_PROFILE
  }
}

/** The student's GPA and IELTS, kept in the browser so every scholarship view shares it. */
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

  const hasProfile = profile.gpa !== undefined || profile.ielts !== undefined
  const query = {
    ...(profile.gpa !== undefined && { gpa: profile.gpa, gpaScale: profile.gpaScale }),
    ...(profile.ielts !== undefined && { ielts: profile.ielts }),
  }

  return { profile, hasProfile, query, setProfile }
}
