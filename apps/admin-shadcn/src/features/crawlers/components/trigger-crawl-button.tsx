'use client'

import { Button } from '@workspace/ui/components/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { PlayIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { SOURCE_ITEMS, SOURCE_LABELS } from '@/features/crawlers/format'
import { $api } from '@/lib/api'
import { ApiClientError } from '@/lib/api-error'

import type { CrawlSource } from '@/features/crawlers/format'

interface TriggerCrawlButtonProps {
  /** A run is in progress, so another cannot start */
  isRunning: boolean
  onTriggered: () => void
}

export function TriggerCrawlButton({ isRunning, onTriggered }: TriggerCrawlButtonProps) {
  const [source, setSource] = useState<CrawlSource>('GOV_SEEDS')

  const trigger = $api.useMutation('post', '/api/v1/crawlers/trigger', {
    onSuccess: () => {
      toast.success(`Đã bắt đầu crawl: ${SOURCE_LABELS[source]}`)
      onTriggered()
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiClientError && error.status === 409
          ? 'Đang có một lượt crawl chạy. Hãy chờ lượt đó kết thúc.'
          : 'Không bắt đầu được lượt crawl. Hãy thử lại.',
      )
      onTriggered()
    },
  })

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        items={SOURCE_ITEMS}
        value={source}
        onValueChange={(value) => setSource((value as CrawlSource | null) ?? 'GOV_SEEDS')}
      >
        <SelectTrigger className="w-[220px]" aria-label="Nguồn crawl">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SOURCE_ITEMS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        disabled={isRunning || trigger.isPending}
        onClick={() => trigger.mutate({ body: { source } })}
      >
        <PlayIcon aria-hidden />
        Chạy crawl nền
      </Button>
    </div>
  )
}
