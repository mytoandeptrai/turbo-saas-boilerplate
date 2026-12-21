import { ExternalLinkIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'

import { CopyableText } from '@/components/copyable-text'

const BASESCAN_TX_URL = 'https://basescan.org/tx/'

/** Copyable tx hash with a link to the transaction on BaseScan */
export function TxHashLink({ value }: Readonly<{ value: string | null }>) {
  const t = useTranslations('transactions')
  if (!value) return <span className="text-muted-foreground">—</span>
  return (
    <span className="inline-flex items-center gap-1.5">
      <CopyableText value={value} />
      <a
        href={`${BASESCAN_TX_URL}${value}`}
        target="_blank"
        rel="noopener noreferrer"
        title={t('openExplorer')}
        aria-label={`${t('openExplorer')} ${value}`}
        className="rounded text-muted-foreground hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <ExternalLinkIcon className="size-3.5" />
      </a>
    </span>
  )
}
