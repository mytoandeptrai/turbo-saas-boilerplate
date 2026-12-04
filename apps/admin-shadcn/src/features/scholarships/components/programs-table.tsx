'use client'

import Link from 'next/link'

import { appPaths } from '@/config/app-paths'
import { DirectoryTable } from '@/features/scholarships/components/directory-table'
import { MatchCategoryBadge } from '@/features/scholarships/components/scholarship-badges'
import {
  countryName,
  DEGREE_LABELS,
  formatMoney,
  formatRequirements,
} from '@/features/scholarships/format'

import type { Program } from '@/features/scholarships/format'
import type { ColumnDef, OnChangeFn, SortingState } from '@tanstack/react-table'

const columns: ColumnDef<Program>[] = [
  {
    accessorKey: 'programName',
    header: 'Program',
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
    header: 'University',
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
    header: 'Degree',
    enableSorting: false,
    cell: ({ row }) => DEGREE_LABELS[row.original.degreeLevel],
  },
  {
    accessorKey: 'annualTuition',
    header: 'Tuition / year',
    cell: ({ row }) => (
      <span className="tabular-nums">
        {formatMoney(row.original.annualTuition, row.original.tuitionCurrency)}
      </span>
    ),
  },
  {
    id: 'living',
    header: 'Living cost / year',
    enableSorting: false,
    cell: ({ row }) => (
      <span className="tabular-nums">
        {formatMoney(row.original.estimatedAnnualLivingCost, row.original.livingCostCurrency)}
      </span>
    ),
  },
  {
    id: 'requirements',
    header: 'Requirements',
    enableSorting: false,
    cell: ({ row }) =>
      formatRequirements(row.original.eligibility) || (
        <span className="text-muted-foreground">Not stated</span>
      ),
  },
  {
    id: 'match',
    header: 'Match',
    enableSorting: false,
    cell: ({ row }) => <MatchCategoryBadge category={row.original.matchCategory} />,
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
    <DirectoryTable columns={columns} emptyText="No programs match these filters." {...props} />
  )
}
