import Link from 'next/link'

import { appPaths } from '@/config/app-paths'
import { countryName } from '@/features/scholarships/format'
import { FinancialProof } from '@/features/visa-pathways/components/financial-proof'
import {
  CategoryBadge,
  QuotaStatusBadge,
  VerdictBadge,
} from '@/features/visa-pathways/components/visa-badges'
import { formatAgeRange, formatVnd } from '@/features/visa-pathways/format'

import type { VisaPathway } from '@/features/visa-pathways/format'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className="text-right text-slate-900">{children}</dd>
    </div>
  )
}

export function VisaCard({ pathway }: { pathway: VisaPathway }) {
  const { assessment } = pathway

  return (
    <article className="relative flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-5 transition-colors hover:border-slate-400">
      <header className="space-y-2">
        <p className="text-xs tracking-wide text-slate-500 uppercase">
          {countryName(pathway.country)}
        </p>
        <h2 className="text-lg leading-snug font-semibold text-slate-900">
          <Link
            href={appPaths.visaPathways.detail.getHref(pathway.slug)}
            className="after:absolute after:inset-0 hover:underline hover:underline-offset-4"
          >
            {pathway.visaSubclass}
          </Link>
        </h2>
        <div className="flex flex-wrap gap-2">
          <QuotaStatusBadge pathway={pathway} />
          <CategoryBadge category={pathway.category} />
          {assessment && <VerdictBadge verdict={assessment.verdict} />}
        </div>
      </header>

      <dl className="space-y-1.5">
        <Row label="Độ tuổi">{formatAgeRange(pathway.minAge, pathway.maxAge)}</Row>
        <Row label="Học vấn">{pathway.educationMin ?? 'Không nêu'}</Row>
        <Row label="Tiếng Anh">{pathway.englishRequirement ?? 'Không nêu'}</Row>
        <Row label="Chứng minh tài chính">
          <FinancialProof pathway={pathway} />
        </Row>
      </dl>

      {assessment && (assessment.notes.length > 0 || assessment.fundsShortfallVnd > 0) && (
        <ul className="space-y-1 rounded-lg bg-[#FAF9F6] p-3 text-sm text-slate-700">
          {assessment.fundsShortfallVnd > 0 && (
            <li>
              Bạn còn thiếu {formatVnd(assessment.fundsShortfallVnd)} so với mức chứng minh tài
              chính.
            </li>
          )}
          {assessment.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
      <p className="mt-auto text-sm font-medium text-slate-900 underline underline-offset-4">
        Xem hướng dẫn chi tiết
      </p>
    </article>
  )
}
