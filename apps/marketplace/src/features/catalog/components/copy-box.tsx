'use client'

import { cn } from '@workspace/ui/lib/utils'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

/** One-line snippet with a copy button */
export function CopyBox({ value, className }: Readonly<{ value: string; className?: string }>) {
  const t = useTranslations('common')
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      aria-label={`${t('copy')}: ${value}`}
      className={cn(
        'flex w-full items-center gap-3 rounded-md border bg-background/70 px-3 py-2 text-left font-mono text-xs transition-colors hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        className,
      )}
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        })
      }}
    >
      <span className="min-w-0 flex-1 break-words">{value}</span>
      {copied ? (
        <CheckIcon className="size-3.5 shrink-0 text-signal" />
      ) : (
        <CopyIcon className="size-3.5 shrink-0 text-muted-foreground" />
      )}
    </button>
  )
}
