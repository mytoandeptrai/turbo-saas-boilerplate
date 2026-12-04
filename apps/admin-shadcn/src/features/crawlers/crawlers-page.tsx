'use client'

import { useState } from 'react'

import { TablePageHeader } from '@/components/table-page-header'
import { TablePagination } from '@/components/table-pagination'
import { CrawlStatusBadge } from '@/features/crawlers/components/crawl-status-badge'
import { CrawlerLogsTable } from '@/features/crawlers/components/crawler-logs-table'
import { TriggerCrawlButton } from '@/features/crawlers/components/trigger-crawl-button'
import { pollInterval } from '@/features/crawlers/format'
import { $api } from '@/lib/api'

const PAGE_SIZE = 20

export function CrawlersPage() {
  const [page, setPage] = useState(1)

  const { data, isLoading, isError, refetch } = $api.useQuery(
    'get',
    '/api/v1/crawlers/logs',
    { params: { query: { page, pageSize: PAGE_SIZE } } },
    { refetchInterval: (query) => pollInterval(query.state.data?.running) },
  )

  const total = data?.total ?? 0
  const running = data?.running ?? 0

  return (
    <div className="flex flex-col gap-4 p-4 pt-0">
      <TablePageHeader
        title="Crawlers"
        description={
          total > 0 ? `${total} dòng nhật ký, tự làm mới` : 'Nhật ký crawl, tự làm mới'
        }
        actions={
          <TriggerCrawlButton
            isRunning={running > 0}
            onTriggered={() => {
              setPage(1)
              void refetch()
            }}
          />
        }
        hint="Mỗi lúc chỉ chạy một lượt. Scholars4dev lấy 5 bài mới nhất mỗi lượt; trang chưa đổi nội dung sẽ được bỏ qua, không gọi LLM."
      />

      <div className="flex items-center gap-2 text-sm" aria-live="polite">
        {running > 0 ? (
          <>
            <CrawlStatusBadge status="RUNNING" />
            <span className="text-muted-foreground">Đang có lượt crawl chạy nền.</span>
          </>
        ) : (
          <span className="text-muted-foreground">Không có lượt crawl nào đang chạy.</span>
        )}
      </div>

      {isError && (
        <p className="text-sm text-rose-700">Không tải được nhật ký crawl. Hãy thử lại sau.</p>
      )}

      <CrawlerLogsTable data={data?.data ?? []} isLoading={isLoading} />

      <TablePagination
        page={page}
        totalPages={Math.ceil(total / PAGE_SIZE)}
        onPageChange={setPage}
      />
    </div>
  )
}
