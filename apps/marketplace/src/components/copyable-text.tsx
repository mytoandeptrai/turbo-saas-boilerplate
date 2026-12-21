'use client'

import { CheckIcon, CopyIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { shorten } from '@/lib/format'

/** Truncated address or hash with copy-to-clipboard */
export function CopyableText({
  value,
  full = false,
}: Readonly<{ value: string | null; full?: boolean }>) {
  const t = useTranslations('common')
  const [copied, setCopied] = useState(false)
  if (!value) return <span className="text-muted-foreground">—</span>
  return (
    <button
      type="button"
      title={value}
      aria-label={`${t('copy')} ${value}`}
      className="inline-flex max-w-full items-center gap-1 rounded font-mono text-xs hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 1200)
        })
      }}
    >
      <span className={full ? 'text-left break-all' : 'truncate'}>
        {full ? value : shorten(value)}
      </span>
      {copied ? (
        <CheckIcon className="size-3 shrink-0 text-emerald-600" />
      ) : (
        <CopyIcon className="size-3 shrink-0 opacity-50" />
      )}
    </button>
  )
}
