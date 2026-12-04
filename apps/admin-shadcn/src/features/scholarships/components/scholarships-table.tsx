'use client'

import Link from 'next/link'

import { appPaths } from '@/config/app-paths'
import { DirectoryTable } from '@/features/scholarships/components/directory-table'
import {
  ApplicationStatusBadge,
  FundingTypeBadge,
  MatchCategoryBadge,
} from '@/features/scholarships/components/scholarship-badges'
import {
  countryName,
  formatDate,
  formatMoney,
  formatRequirements,
} from '@/features/scholarships/format'

import type { Scholarship } from '@/features/scholarships/format'
import type { ColumnDef, OnChangeFn, SortingState } from '@tanstack/react-table'

const columns: ColumnDef<Scholarship>[] = [
  {
    accessorKey: 'title',
    header: 'Scholarship',
    cell: ({ row }) => (
      <div className="max-w-xs whitespace-normal">
        <Link
          href={appPaths.scholarships.detail.getHref(row.original.slug)}
          className="font-medium text-slate-900 underline-offset-4 hover:underline"
        >
          {row.original.title}
        </Link>
        <p className="text-xs text-slate-500 capitalize">{row.original.provider.toLowerCase()}</p>
      </div>
    ),
  },
  {
    id: 'country',
    header: 'Destination',
    enableSorting: false,
    cell: ({ row }) => countryName(row.original.countryCode),
  },
  {
    id: 'funding',
    header: 'Funding',
    enableSorting: false,
    cell: ({ row }) => <FundingTypeBadge fundingType={row.original.fundingType} />,
  },
  {
    accessorKey: 'monthlyStipendAmount',
    header: 'Stipend / month',
    cell: ({ row }) =>
      row.original.monthlyStipendAmount === null ? (
        <span className="text-muted-foreground">—</span>
      ) : (
        <span className="tabular-nums">
          {formatMoney(row.original.monthlyStipendAmount, row.original.currency)}
        </span>
      ),
  },
  {
    accessorKey: 'deadline',
    header: 'Deadline',
    cell: ({ row }) => (
      <div className="space-y-1">
        <div className="tabular-nums">{formatDate(row.original.deadline)}</div>
        <ApplicationStatusBadge status={row.original.applicationStatus} />
      </div>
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

interface ScholarshipsTableProps {
  data: Scholarship[]
  isLoading?: boolean
  sorting: SortingState
  onSortingChange: OnChangeFn<SortingState>
}

export function ScholarshipsTable(props: ScholarshipsTableProps) {
  return (
    <DirectoryTable columns={columns} emptyText="No scholarships match these filters." {...props} />
  )
}
