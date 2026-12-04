'use client'

import { Tooltip, TooltipContent, TooltipTrigger } from '@workspace/ui/components/tooltip'

import { DataTable } from '@/components/data-table/data-table'
import { CrawlStatusBadge } from '@/features/crawlers/components/crawl-status-badge'
import { formatDuration, formatPages, SOURCE_LABELS } from '@/features/crawlers/format'

import type { CrawlerLog } from '@/features/crawlers/format'
import type { ColumnDef } from '@tanstack/react-table'

const DASH = <span className="text-muted-foreground">—</span>

const columns: ColumnDef<CrawlerLog>[] = [
  {
    accessorKey: 'createdAt',
    header: 'Thời điểm',
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleString('vi-VN'),
  },
  {
    accessorKey: 'targetUrl',
    header: 'Đối tượng',
    cell: ({ row }) => {
      const { source, targetUrl } = row.original
      if (source) {
        return (
          <span className="font-medium">
            Lượt crawl: {SOURCE_LABELS[source]}{' '}
            <span className="font-normal text-muted-foreground">
              ({formatPages(row.original)})
            </span>
          </span>
        )
      }
      return (
        <a
          href={targetUrl}
          target="_blank"
          rel="noreferrer"
          className="block max-w-md truncate underline-offset-4 hover:underline"
          title={targetUrl}
        >
          {targetUrl}
        </a>
      )
    },
  },
  {
    accessorKey: 'status',
    header: 'Trạng thái',
    cell: ({ row }) => <CrawlStatusBadge status={row.original.status} />,
  },
  {
    accessorKey: 'recordsIngested',
    header: 'Bản ghi đã nạp',
  },
  {
    accessorKey: 'providerUsed',
    header: 'LLM',
    cell: ({ row }) => row.original.providerUsed ?? DASH,
  },
  {
    accessorKey: 'runDurationMs',
    header: 'Thời gian chạy',
    cell: ({ row }) => formatDuration(row.original.runDurationMs),
  },
  {
    accessorKey: 'errorDetails',
    header: 'Lỗi',
    cell: ({ row }) => {
      const error = row.original.errorDetails
      if (!error) return DASH
      return (
        <Tooltip>
          <TooltipTrigger
            render={<span className="block max-w-xs cursor-default truncate text-rose-700" />}
          >
            {error}
          </TooltipTrigger>
          <TooltipContent>
            <p className="max-w-md break-all whitespace-pre-line">{error}</p>
          </TooltipContent>
        </Tooltip>
      )
    },
  },
]

interface CrawlerLogsTableProps {
  data: CrawlerLog[]
  isLoading?: boolean
}

export function CrawlerLogsTable({ data, isLoading }: CrawlerLogsTableProps) {
  return (
    <DataTable
      columns={columns}
      data={data}
      isLoading={isLoading}
      emptyText="Chưa có lượt crawl nào."
    />
  )
}
