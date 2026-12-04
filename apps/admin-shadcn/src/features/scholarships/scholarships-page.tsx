'use client'

import { Button } from '@workspace/ui/components/button'
import { Checkbox } from '@workspace/ui/components/checkbox'
import { Input } from '@workspace/ui/components/input'
import { Label } from '@workspace/ui/components/label'
import { useState } from 'react'

import { TablePageHeader } from '@/components/table-page-header'
import { TablePagination } from '@/components/table-pagination'
import { FacetFilter } from '@/features/scholarships/components/facet-filter'
import { ProfileMatcherSheet } from '@/features/scholarships/components/profile-matcher-sheet'
import { ProgramsTable } from '@/features/scholarships/components/programs-table'
import { ScholarshipsTable } from '@/features/scholarships/components/scholarships-table'
import {
  COUNTRY_OPTIONS,
  DEGREE_OPTIONS,
  FIELD_OPTIONS,
} from '@/features/scholarships/facet-options'
import { FUNDING_LABELS } from '@/features/scholarships/format'
import { useStudentProfile } from '@/features/scholarships/hooks/use-student-profile'
import { HubSwitcher } from '@/features/study-abroad-hub/hub-switcher'
import { $api } from '@/lib/api'

import type { DegreeLevel, FieldOfStudy, FundingType } from '@/features/scholarships/format'
import type { paths } from '@/lib/api'
import type { SortingState } from '@tanstack/react-table'

const PAGE_SIZE = 10

type View = 'scholarships' | 'programs'
type ScholarshipSort = 'deadline' | 'title' | 'monthlyStipendAmount'
type ProgramSort = 'universityName' | 'programName' | 'annualTuition'

const VIEWS: { value: View; label: string }[] = [
  { value: 'scholarships', label: 'Học bổng' },
  { value: 'programs', label: 'Chương trình' },
]

const DEFAULT_SORTING: Record<View, SortingState> = {
  scholarships: [{ id: 'deadline', desc: false }],
  programs: [{ id: 'universityName', desc: false }],
}

const FUNDING_OPTIONS = (Object.keys(FUNDING_LABELS) as FundingType[]).map((value) => ({
  value,
  label: FUNDING_LABELS[value],
}))

type ScholarshipList =
  paths['/api/scholarships']['get']['responses']['200']['content']['application/json']
type ProgramList = paths['/api/programs']['get']['responses']['200']['content']['application/json']

interface ScholarshipsPageProps {
  initialView?: View
  /** First page of each list in its default order, rendered on the server */
  initialScholarships?: ScholarshipList
  initialPrograms?: ProgramList
  /** Countries preselected by a country landing page */
  initialCountryCodes?: string[]
  title?: string
  description?: string
}

export function ScholarshipsPage({
  initialView = 'scholarships',
  initialScholarships,
  initialPrograms,
  initialCountryCodes = [],
  title = 'Tra cứu học bổng',
  description = 'So sánh học bổng và chương trình theo chi phí thực, không theo quảng cáo.',
}: ScholarshipsPageProps) {
  const [view, setView] = useState<View>(initialView)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [countryCodes, setCountryCodes] = useState<string[]>(initialCountryCodes)
  const [degreeLevels, setDegreeLevels] = useState<DegreeLevel[]>([])
  const [fieldsOfStudy, setFieldsOfStudy] = useState<FieldOfStudy[]>([])
  const [fundingTypes, setFundingTypes] = useState<FundingType[]>([])
  const [eligibleOnly, setEligibleOnly] = useState(false)
  const [sorting, setSorting] = useState(DEFAULT_SORTING)
  const { profile, query: profileQuery, hasProfile, hasPreferences } = useStudentProfile()

  const sort = sorting[view][0]
  // The server rendered page one in the default order for the countries the page opened with
  const isInitialList =
    page === 1 &&
    !search.trim() &&
    countryCodes.length === initialCountryCodes.length &&
    countryCodes.every((code) => initialCountryCodes.includes(code)) &&
    degreeLevels.length === 0 &&
    fieldsOfStudy.length === 0 &&
    fundingTypes.length === 0 &&
    Object.keys(profileQuery).length === 0 &&
    sort === DEFAULT_SORTING[view][0]
  const sharedQuery = {
    page,
    pageSize: PAGE_SIZE,
    ...(search.trim() && { q: search.trim() }),
    ...(countryCodes.length > 0 && { countryCodes }),
    ...(degreeLevels.length > 0 && { degreeLevels }),
    ...(fieldsOfStudy.length > 0 && { fieldsOfStudy }),
    ...(hasProfile && eligibleOnly && { eligibleOnly: true }),
    ...profileQuery,
    sortOrder: sort?.desc ? ('desc' as const) : ('asc' as const),
  }

  const scholarships = $api.useQuery(
    'get',
    '/api/scholarships',
    {
      params: {
        query: {
          ...sharedQuery,
          ...(fundingTypes.length > 0 && { fundingTypes }),
          sortBy: sort?.id as ScholarshipSort,
        },
      },
    },
    {
      enabled: view === 'scholarships',
      ...(isInitialList && { initialData: initialScholarships }),
    },
  )
  const programs = $api.useQuery(
    'get',
    '/api/programs',
    { params: { query: { ...sharedQuery, sortBy: sort?.id as ProgramSort } } },
    { enabled: view === 'programs', ...(isInitialList && { initialData: initialPrograms }) },
  )

  const total = (view === 'scholarships' ? scholarships.data?.total : programs.data?.total) ?? 0
  const totalPages = Math.ceil(total / PAGE_SIZE)
  // A profile edit can shrink the result set below the current page
  if (total > 0 && page > totalPages) setPage(totalPages)

  /** Any change to what is listed starts again from the first page. */
  function resetPage<TArgs extends unknown[]>(update: (...args: TArgs) => void) {
    return (...args: TArgs) => {
      update(...args)
      setPage(1)
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4 pt-0 text-slate-900">
      <HubSwitcher active="scholarships" />
      <TablePageHeader title={title} description={description} actions={<ProfileMatcherSheet />} />

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-stone-200 bg-[#FAF9F6] p-3">
        <div className="flex rounded-md border border-stone-200 bg-white p-0.5" role="tablist">
          {VIEWS.map((item) => (
            <Button
              key={item.value}
              role="tab"
              size="sm"
              variant={view === item.value ? 'default' : 'ghost'}
              aria-selected={view === item.value}
              onClick={resetPage(() => setView(item.value))}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <Input
          type="search"
          placeholder={view === 'scholarships' ? 'Tìm học bổng…' : 'Tìm chương trình…'}
          aria-label="Tìm kiếm"
          value={search}
          onChange={resetPage((event: React.ChangeEvent<HTMLInputElement>) =>
            setSearch(event.target.value),
          )}
          className="h-8 w-56 bg-white"
        />
        <FacetFilter
          label="Quốc gia"
          options={COUNTRY_OPTIONS}
          selected={countryCodes}
          onChange={resetPage(setCountryCodes)}
        />
        <FacetFilter
          label="Bậc học"
          options={DEGREE_OPTIONS}
          selected={degreeLevels}
          onChange={resetPage(setDegreeLevels)}
        />
        <FacetFilter
          label="Ngành học"
          options={FIELD_OPTIONS}
          selected={fieldsOfStudy}
          onChange={resetPage(setFieldsOfStudy)}
        />
        {view === 'scholarships' && (
          <FacetFilter
            label="Mức tài trợ"
            options={FUNDING_OPTIONS}
            selected={fundingTypes}
            onChange={resetPage(setFundingTypes)}
          />
        )}
        {hasPreferences && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetPage(() => {
              setCountryCodes(profile.countryCodes)
              setDegreeLevels(profile.degreeLevels)
              setFieldsOfStudy(profile.fieldsOfStudy)
            })}
          >
            Lọc theo hồ sơ
          </Button>
        )}
        <div className="ml-auto flex items-center gap-2">
          <Checkbox
            id="eligible-only"
            checked={hasProfile && eligibleOnly}
            disabled={!hasProfile}
            onCheckedChange={resetPage((checked: boolean) => setEligibleOnly(checked))}
          />
          <Label htmlFor="eligible-only" className="text-sm font-normal text-slate-700">
            Chỉ hiện mục hồ sơ của tôi đủ điều kiện
          </Label>
        </div>
      </div>

      {(view === 'scholarships' ? scholarships.isError : programs.isError) && (
        <p className="text-sm text-rose-700">Không tải được dữ liệu. Hãy thử lại sau ít phút.</p>
      )}
      {view === 'scholarships' ? (
        <ScholarshipsTable
          data={scholarships.data?.data ?? []}
          isLoading={scholarships.isLoading}
          sorting={sorting.scholarships}
          onSortingChange={resetPage((updater) =>
            setSorting((current) => ({
              ...current,
              scholarships: typeof updater === 'function' ? updater(current.scholarships) : updater,
            })),
          )}
        />
      ) : (
        <ProgramsTable
          data={programs.data?.data ?? []}
          isLoading={programs.isLoading}
          sorting={sorting.programs}
          onSortingChange={resetPage((updater) =>
            setSorting((current) => ({
              ...current,
              programs: typeof updater === 'function' ? updater(current.programs) : updater,
            })),
          )}
        />
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{total} kết quả</p>
        <TablePagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </div>
    </div>
  )
}
