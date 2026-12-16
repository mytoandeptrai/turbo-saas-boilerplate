import { Badge } from '@workspace/ui/components/badge'
import { Loader2Icon } from 'lucide-react'

import { STATUS_LABELS } from '@/features/crawlers/format'

import type { CrawlerLog } from '@/features/crawlers/format'

export function CrawlStatusBadge({ status }: { status: CrawlerLog['status'] }) {
  if (status === 'RUNNING') {
    return (
      <Badge variant="outline" className="border-sky-600 text-sky-700">
        <Loader2Icon className="animate-spin" aria-hidden />
        {STATUS_LABELS[status]}
      </Badge>
    )
  }
  if (status === 'SUCCESS') {
    return (
      <Badge variant="outline" className="border-green-600 text-green-600">
        {STATUS_LABELS[status]}
      </Badge>
    )
  }
  return <Badge variant="destructive">{STATUS_LABELS[status]}</Badge>
}
