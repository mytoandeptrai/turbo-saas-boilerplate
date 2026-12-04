'use client'

import Link from 'next/link'

import { appPaths } from '@/config/app-paths'
import { DirectoryTable } from '@/features/scholarships/components/directory-table'
import {
  MatchCategoryBadge,
  MatchReasons,
} from '@/features/scholarships/components/scholarship-badges'
import {
  countryName,
  DEGREE_LABELS,
  FIELD_LABELS,
  formatMoney,
  formatRequirements,
} from '@/features/scholarships/format'

import type { Program } from '@/features/scholarships/format'
import type { ColumnDef, OnChangeFn, SortingState } from '@tanstack/react-table'

const columns: ColumnDef<Program>[] = [
  {
    accessorKey: 'programName',
    header: 'Chương trình',
    cell: ({ row }) => (
      <Link
        href={appPaths.programs.detail.getHref(row.original.id)}
        className="block max-w-56 font-medium whitespace-normal text-slate-900 underline-offset-4 hover:underline"
      >
        {row.original.programName}
      </Link>
    ),
  },
  {
    accessorKey: 'universityName',
    header: 'Trường',
    cell: ({ row }) => (
      <div className="max-w-56 whitespace-normal">
        {row.original.universityName}
        <p className="text-xs text-slate-500">
          {row.original.city}, {countryName(row.original.countryCode)}
        </p>
      </div>
    ),
  },
  {
    id: 'degree',
    header: 'Bậc học',
    enableSorting: false,
    cell: ({ row }) => DEGREE_LABELS[row.original.degreeLevel],
  },
  {
    id: 'field',
    header: 'Ngành',
    enableSorting: false,
    cell: ({ row }) =>
      row.original.fieldOfStudy ? (
        FIELD_LABELS[row.original.fieldOfStudy]
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    accessorKey: 'annualTuition',
    header: 'Học phí / năm',
    cell: ({ row }) => (
      <span className="tabular-nums">
        {formatMoney(row.original.annualTuition, row.original.tuitionCurrency)}
      </span>
    ),
  },
  {
    id: 'living',
    header: 'Sinh hoạt phí / năm',
    enableSorting: false,
    cell: ({ row }) => (
      <span className="tabular-nums">
        {formatMoney(row.original.estimatedAnnualLivingCost, row.original.livingCostCurrency)}
      </span>
    ),
  },
  {
    id: 'requirements',
    header: 'Yêu cầu',
    enableSorting: false,
    cell: ({ row }) =>
      formatRequirements(row.original.eligibility) || (
        <span className="text-muted-foreground">Không nêu</span>
      ),
  },
  {
    id: 'match',
    header: 'Mức phù hợp',
    enableSorting: false,
    cell: ({ row }) => (
      <div className="space-y-1">
        <MatchCategoryBadge category={row.original.matchCategory} />
        <MatchReasons reasons={row.original.matchReasons} />
      </div>
    ),
  },
]

interface ProgramsTableProps {
  data: Program[]
  isLoading?: boolean
  sorting: SortingState
  onSortingChange: OnChangeFn<SortingState>
}

export function ProgramsTable(props: ProgramsTableProps) {
  return (
    <DirectoryTable
      columns={columns}
      emptyText="Không có chương trình nào khớp bộ lọc."
      {...props}
    />
  )
}
