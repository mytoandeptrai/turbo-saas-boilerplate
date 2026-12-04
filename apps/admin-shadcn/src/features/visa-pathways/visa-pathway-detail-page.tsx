'use client'

import { Skeleton } from '@workspace/ui/components/skeleton'

import { appPaths } from '@/config/app-paths'
import { DetailLayout, Fact } from '@/features/scholarships/components/detail-layout'
import { countryName, formatDate } from '@/features/scholarships/format'
import { FinancialProof } from '@/features/visa-pathways/components/financial-proof'
import { CategoryBadge, QuotaStatusBadge } from '@/features/visa-pathways/components/visa-badges'
import { formatAgeRange, parseSummary } from '@/features/visa-pathways/format'
import { $api } from '@/lib/api'

const HYPE_CHECKS = [
  'No agency can guarantee a visa, a ballot place or a job offer: the decision is the government’s alone.',
  'The proof of funds must be your own money, held as the authority requires. Borrowed “show money” is grounds for refusal.',
  'Government fees are published on the official page. Anything above them is a service fee you can decline.',
]

export function VisaPathwayDetailPage({ id }: { id: string }) {
  const { data, isLoading } = $api.useQuery('get', '/api/v1/visa-pathways/{id}', {
    params: { path: { id } },
  })

  if (isLoading) return <Skeleton className="m-4 h-96" />
  if (!data) {
    return <p className="p-4 pt-0 text-sm text-slate-600">This visa pathway could not be found.</p>
  }

  const summary = parseSummary(data.summaryMd)
  const hasWrittenSteps = summary.some((block) => block.kind === 'steps')

  return (
    <DetailLayout
      backHref={appPaths.visaPathways.href}
      backLabel="Visa pathways"
      title={data.visaSubclass}
      subtitle={countryName(data.country)}
      badges={
        <>
          <QuotaStatusBadge pathway={data} />
          <CategoryBadge category={data.category} />
        </>
      }
    >
      <dl className="grid gap-4 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
        <Fact label="Age">{formatAgeRange(data.minAge, data.maxAge)}</Fact>
        <Fact label="Minimum education">{data.educationMin ?? 'Not stated'}</Fact>
        <Fact label="English">{data.englishRequirement ?? 'Not stated'}</Fact>
        <Fact label="Proof of funds">
          <FinancialProof pathway={data} />
        </Fact>
        <Fact label="Places per year">
          {data.quotaPerYear === null ? 'No cap stated' : data.quotaPerYear.toLocaleString('en-US')}
        </Fact>
        <Fact label="Last updated">{formatDate(data.updatedAt)}</Fact>
      </dl>

      <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 text-sm text-slate-700">
        {summary.map((block, index) => {
          const key = `${block.kind}-${index}`
          if (block.kind === 'heading') {
            return (
              <h2 key={key} className="pt-2 font-semibold text-slate-900">
                {block.text}
              </h2>
            )
          }
          if (block.kind === 'steps') {
            return (
              <ol key={key} className="list-decimal space-y-1 pl-5">
                {block.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            )
          }
          return <p key={key}>{block.text}</p>
        })}
        {!hasWrittenSteps && data.processingSteps.length > 0 && (
          <>
            <h2 className="pt-2 font-semibold text-slate-900">Realistic steps</h2>
            <ol className="list-decimal space-y-1 pl-5">
              {data.processingSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </>
        )}
      </section>

      <section className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <h2 className="font-semibold">Before you pay an agency</h2>
        <ul className="list-disc space-y-1 pl-5">
          {HYPE_CHECKS.map((check) => (
            <li key={check}>{check}</li>
          ))}
        </ul>
      </section>

      <a
        href={data.officialUrl}
        target="_blank"
        rel="noreferrer"
        className="text-sm text-slate-700 underline underline-offset-4 hover:text-slate-900"
      >
        Check the official government page
      </a>
    </DetailLayout>
  )
}
