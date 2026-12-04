import Link from 'next/link'

import { appPaths } from '@/config/app-paths'

interface DetailLayoutProps {
  backHref: string
  backLabel: string
  title: string
  subtitle: React.ReactNode
  badges?: React.ReactNode
  children: React.ReactNode
}

export function DetailLayout({
  backHref,
  backLabel,
  title,
  subtitle,
  badges,
  children,
}: DetailLayoutProps) {
  return (
    <div className="flex flex-col gap-6 p-4 pt-0 text-slate-900">
      <div className="space-y-2">
        <Link href={backHref} className="text-sm text-slate-500 hover:text-slate-900">
          ← {backLabel}
        </Link>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-sm text-slate-600">{subtitle}</p>
        {badges && <div className="flex flex-wrap gap-2">{badges}</div>}
      </div>
      {children}
    </div>
  )
}

export function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs tracking-wide text-slate-500 uppercase">{label}</dt>
      <dd className="text-sm text-slate-900">{children}</dd>
    </div>
  )
}

export function DetailNotFound({ what }: { what: string }) {
  return (
    <div className="p-4 pt-0 text-sm text-slate-600">
      This {what} could not be found.{' '}
      <Link href={appPaths.scholarships.href} className="underline underline-offset-4">
        Back to the directory
      </Link>
    </div>
  )
}
