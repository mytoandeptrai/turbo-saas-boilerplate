'use client'

import Link from 'next/link'

import { appPaths } from '@/config/app-paths'
import { DirectoryTable } from '@/features/scholarships/components/directory-table'
import {
  ApplicationStatusBadge,
  FundingTypeBadge,
  MatchCategoryBadge,
  MatchReasons,
} from '@/features/scholarships/components/scholarship-badges'
import {
  countryName,
  formatDate,
  formatFields,
  formatMoney,
  formatRequirements,
  PROVIDER_LABELS,
} from '@/features/scholarships/format'

import type { Scholarship } from '@/features/scholarships/format'
import type { ColumnDef, OnChangeFn, SortingState } from '@tanstack/react-table'

const columns: ColumnDef<Scholarship>[] = [
  {
    accessorKey: 'title',
    header: 'Học bổng',
    cell: ({ row }) => (
      <div className="max-w-xs whitespace-normal">
        <Link
          href={appPaths.scholarships.detail.getHref(row.original.slug)}
          className="font-medium text-slate-900 underline-offset-4 hover:underline"
        >
          {row.original.title}
        </Link>
        <p className="text-xs text-slate-500">{PROVIDER_LABELS[row.original.provider]}</p>
      </div>
    ),
  },
  {
    id: 'country',
    header: 'Điểm đến',
    enableSorting: false,
    cell: ({ row }) => countryName(row.original.countryCode),
  },
  {
    id: 'fields',
    header: 'Ngành',
    enableSorting: false,
    cell: ({ row }) => (
      <div className="max-w-40 whitespace-normal">{formatFields(row.original.fieldsOfStudy)}</div>
    ),
  },
  {
    id: 'funding',
    header: 'Mức tài trợ',
    enableSorting: false,
    cell: ({ row }) => <FundingTypeBadge fundingType={row.original.fundingType} />,
  },
  {
    accessorKey: 'monthlyStipendAmount',
    header: 'Sinh hoạt phí / tháng',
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
    header: 'Hạn nộp',
    cell: ({ row }) => (
      <div className="space-y-1">
        <div className="tabular-nums">{formatDate(row.original.deadline)}</div>
        <ApplicationStatusBadge status={row.original.applicationStatus} />
      </div>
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

interface ScholarshipsTableProps {
  data: Scholarship[]
  isLoading?: boolean
  sorting: SortingState
  onSortingChange: OnChangeFn<SortingState>
}

export function ScholarshipsTable(props: ScholarshipsTableProps) {
  return (
    <DirectoryTable columns={columns} emptyText="Không có học bổng nào khớp bộ lọc." {...props} />
  )
}
