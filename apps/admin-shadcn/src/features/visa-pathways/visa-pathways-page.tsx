'use client'

import { Skeleton } from '@workspace/ui/components/skeleton'
import { useState } from 'react'

import { TablePageHeader } from '@/components/table-page-header'
import { HubSwitcher } from '@/features/study-abroad-hub/hub-switcher'
import { VisaCard } from '@/features/visa-pathways/components/visa-card'
import { EMPTY_FILTERS, VisaFiltersPanel } from '@/features/visa-pathways/components/visa-filters'
import { $api } from '@/lib/api'

import type { VisaFilters } from '@/features/visa-pathways/components/visa-filters'

const PAGE_SIZE = 100

function toProfile(filters: VisaFilters) {
  return {
    ...(filters.age !== null && { age: filters.age }),
    ...(filters.ielts !== null && { ielts: filters.ielts }),
    ...(filters.educationLevel !== null && { educationLevel: filters.educationLevel }),
    ...(filters.availableFundsVnd !== undefined && {
      availableFundsVnd: filters.availableFundsVnd,
    }),
  }
}

export function VisaPathwaysPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const profile = toProfile(filters)
  const hasProfile = Object.keys(profile).length > 0
  // A profile is personal data: it goes in the body of POST /match, never in a URL
  const useMatch = hasProfile

  const search = $api.useQuery(
    'get',
    '/api/v1/visa-pathways',
    {
      params: {
        query: {
          pageSize: PAGE_SIZE,
          ...(filters.countries.length > 0 && { countries: filters.countries }),
        },
      },
    },
    { enabled: !useMatch },
  )
  const match = $api.useQuery(
    'post',
    '/api/v1/visa-pathways/match',
    {
      body: {
        ...profile,
        ...(filters.countries.length > 0 && { targetCountries: filters.countries }),
      },
    },
    { enabled: useMatch },
  )

  const active = useMatch ? match : search
  const loaded = active.data?.data ?? []
  const pathways =
    useMatch && !filters.includeOutOfReach
      ? loaded.filter((pathway) => pathway.assessment?.verdict !== 'NOT_ELIGIBLE')
      : loaded

  return (
    <div className="flex flex-col gap-4 p-4 pt-0 text-slate-900">
      <HubSwitcher active="visa-pathways" />
      <TablePageHeader
        title="Visa & working holiday pathways"
        description="Official criteria, quotas and proof of funds, checked against your profile. No visa here is guaranteed."
      />
      <VisaFiltersPanel filters={filters} onChange={setFilters} />

      {active.isError && (
        <p className="text-sm text-rose-700">Visa pathways could not be loaded.</p>
      )}
      {active.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      ) : (
        <>
          <p className="text-sm text-slate-500">
            {pathways.length} pathway{pathways.length === 1 ? '' : 's'}
            {hasProfile && !filters.includeOutOfReach && ' you are not ruled out of'}
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            {pathways.map((pathway) => (
              <VisaCard key={pathway.id} pathway={pathway} />
            ))}
          </div>
          {pathways.length === 0 && !active.isError && (
            <p className="rounded-lg border border-dashed border-stone-300 p-8 text-center text-sm text-slate-600">
              {hasProfile
                ? 'No pathway fits these filters. Tick “Also show pathways out of my reach” to see what is missing.'
                : 'No pathway is listed for these countries yet. Pick another country or clear the filters.'}
            </p>
          )}
        </>
      )}
    </div>
  )
}
