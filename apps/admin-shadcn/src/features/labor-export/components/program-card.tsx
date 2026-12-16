import Link from 'next/link'

import { appPaths } from '@/config/app-paths'
import { ToneBadge } from '@/features/labor-export/components/labor-badges'
import {
  countryName,
  formatAges,
  PROGRAM_TYPE_LABELS,
  SOURCE_TYPES,
} from '@/features/labor-export/format'

import type { LaborProgram } from '@/features/labor-export/format'

export function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className="text-right text-slate-900">{children}</dd>
    </div>
  )
}

export function ProgramCard({ program }: { program: LaborProgram }) {
  const source = SOURCE_TYPES[program.sourceType]

  return (
    <article className="relative flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-5 transition-colors hover:border-slate-400">
      <header className="space-y-2">
        <p className="text-xs tracking-wide text-slate-500 uppercase">
          {countryName(program.country)}
        </p>
        <h3 className="text-lg leading-snug font-semibold text-slate-900">
          <Link
            href={appPaths.laborExport.programs.getHref(program.slug)}
            className="after:absolute after:inset-0 hover:underline hover:underline-offset-4"
          >
            {program.name}
          </Link>
        </h3>
        <div className="flex flex-wrap gap-2">
          <ToneBadge tone="neutral">{PROGRAM_TYPE_LABELS[program.programType]}</ToneBadge>
          <ToneBadge tone={source.tone}>{source.label}</ToneBadge>
        </div>
      </header>
      <dl className="space-y-1.5">
        <Row label="Độ tuổi">{formatAges(program.minAge, program.maxAge)}</Row>
        <Row label="Ngoại ngữ">{program.languageRequirement ?? 'Không nêu'}</Row>
        <Row label="Thời hạn">{program.contractDuration ?? 'Không nêu'}</Row>
        <Row label="Thu nhập">{program.salary ?? 'Không nêu'}</Row>
      </dl>
      <p className="mt-auto text-sm font-medium text-slate-900 underline underline-offset-4">
        Xem điều kiện và cách tham gia
      </p>
    </article>
  )
}
