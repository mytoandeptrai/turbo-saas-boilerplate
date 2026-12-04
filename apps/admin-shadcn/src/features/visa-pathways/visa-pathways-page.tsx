'use client'

import { Skeleton } from '@workspace/ui/components/skeleton'
import { useState } from 'react'

import { TablePageHeader } from '@/components/table-page-header'
import { HubSwitcher } from '@/features/study-abroad-hub/hub-switcher'
import { VisaCard } from '@/features/visa-pathways/components/visa-card'
import { EMPTY_FILTERS, VisaFiltersPanel } from '@/features/visa-pathways/components/visa-filters'
import { $api } from '@/lib/api'

import type { VisaFilters } from '@/features/visa-pathways/components/visa-filters'
import type { paths } from '@/lib/api'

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

type VisaPathwayList =
  paths['/api/v1/visa-pathways']['get']['responses']['200']['content']['application/json']

interface VisaPathwaysPageProps {
  /** The unfiltered list, rendered on the server */
  initialData?: VisaPathwayList
  /** Countries preselected by a country landing page */
  initialCountries?: string[]
  title?: string
  description?: string
}

export function VisaPathwaysPage({
  initialData,
  initialCountries = [],
  title = 'Lộ trình visa & working holiday',
  description = 'Điều kiện chính thức, số suất và mức chứng minh tài chính, đối chiếu với hồ sơ của bạn. Không visa nào ở đây được bảo đảm.',
}: VisaPathwaysPageProps) {
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS, countries: initialCountries })
  // The server rendered the list for the countries the page opened with
  const isInitialList =
    filters.countries.length === initialCountries.length &&
    filters.countries.every((country) => initialCountries.includes(country))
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
    { enabled: !useMatch, ...(isInitialList && { initialData }) },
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
      <TablePageHeader title={title} description={description} />
      <VisaFiltersPanel filters={filters} onChange={setFilters} />

      {active.isError && (
        <p className="text-sm text-rose-700">Không tải được danh sách lộ trình visa.</p>
      )}
      {active.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      ) : (
        <>
          <p className="text-sm text-slate-500">
            {pathways.length} lộ trình
            {hasProfile && !filters.includeOutOfReach && ' bạn chưa bị loại'}
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            {pathways.map((pathway) => (
              <VisaCard key={pathway.id} pathway={pathway} />
            ))}
          </div>
          {pathways.length === 0 && !active.isError && (
            <p className="rounded-lg border border-dashed border-stone-300 p-8 text-center text-sm text-slate-600">
              {hasProfile
                ? 'Không có lộ trình nào khớp bộ lọc. Chọn “Hiện cả lộ trình tôi chưa đủ điều kiện” để xem còn thiếu gì.'
                : 'Chưa có lộ trình nào cho các quốc gia này. Hãy chọn quốc gia khác hoặc xoá bộ lọc.'}
            </p>
          )}
        </>
      )}
    </div>
  )
}
