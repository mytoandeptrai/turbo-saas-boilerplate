'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { useState } from 'react'

import { appPaths } from '@/config/app-paths'
import {
  DetailLayout,
  DetailNotFound,
  Fact,
} from '@/features/scholarships/components/detail-layout'
import { NetCostWidget } from '@/features/scholarships/components/net-cost-widget'
import {
  ApplicationStatusBadge,
  FundingTypeBadge,
  MatchCategoryBadge,
} from '@/features/scholarships/components/scholarship-badges'
import {
  countryName,
  DEGREE_LABELS,
  formatDate,
  formatMoney,
  formatRequirements,
} from '@/features/scholarships/format'
import { useStudentProfile } from '@/features/scholarships/hooks/use-student-profile'
import { $api } from '@/lib/api'

export function ScholarshipDetailPage({ slug }: { slug: string }) {
  const { query } = useStudentProfile()
  const [selectedProgramId, setSelectedProgramId] = useState<string | null>(null)

  const { data, isLoading } = $api.useQuery('get', '/api/scholarships/{slug}', {
    params: { path: { slug }, query },
  })

  if (isLoading) return <Skeleton className="m-4 h-96" />
  if (!data) return <DetailNotFound what="scholarship" />

  const programId = selectedProgramId ?? data.programs[0]?.id
  const programItems = data.programs.map((program) => ({
    value: program.id,
    label: `${program.programName} — ${program.universityName}`,
  }))
  const covered = [
    data.coversTuition &&
      `Tuition (${data.tuitionCoveragePercent}%${
        data.annualTuitionWaiverCap === null
          ? ''
          : `, up to ${formatMoney(data.annualTuitionWaiverCap, data.currency)} a year`
      })`,
    data.coversAccommodation && 'Accommodation',
    data.coversHealthInsurance && 'Health insurance',
    data.coversAirfare && 'Airfare',
  ].filter(Boolean)

  const stipendsByDegree = (Object.keys(DEGREE_LABELS) as (keyof typeof DEGREE_LABELS)[]).flatMap(
    (level) => {
      const amount = data.monthlyStipendByDegree[level]
      return amount === undefined
        ? []
        : `${DEGREE_LABELS[level]}: ${formatMoney(amount, data.currency)}`
    },
  )

  return (
    <DetailLayout
      backHref={appPaths.scholarships.href}
      backLabel="All scholarships"
      title={data.title}
      subtitle={data.description ?? `Scholarship in ${countryName(data.countryCode)}`}
      badges={
        <>
          <FundingTypeBadge fundingType={data.fundingType} />
          <ApplicationStatusBadge status={data.applicationStatus} />
          {data.matchCategory && <MatchCategoryBadge category={data.matchCategory} />}
        </>
      }
    >
      <dl className="grid gap-4 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
        <Fact label="Destination">{countryName(data.countryCode)}</Fact>
        <Fact label="Provider">
          <span className="capitalize">{data.provider.toLowerCase()}</span>
        </Fact>
        <Fact label="Degrees">
          {data.degreeLevels.map((level) => DEGREE_LABELS[level]).join(', ') || 'Not stated'}
        </Fact>
        <Fact label="Monthly stipend">
          {stipendsByDegree.length > 0
            ? stipendsByDegree.join(' · ')
            : data.monthlyStipendAmount === null
              ? 'Not stated'
              : formatMoney(data.monthlyStipendAmount, data.currency)}
        </Fact>
        <Fact label="Covers">{covered.join(', ') || 'Not stated'}</Fact>
        <Fact label="Application window">
          {formatDate(data.applicationStart)} → {formatDate(data.deadline)}
        </Fact>
        <Fact label="Intake">
          {[data.intakeSemester?.toLowerCase(), data.intakeYear].filter(Boolean).join(' ') ||
            'Not stated'}
        </Fact>
        <Fact label="Requirements">
          {[formatRequirements(data.eligibility), data.requiresNomination && 'Nomination required']
            .filter(Boolean)
            .join(' · ') || 'Not stated'}
        </Fact>
        <Fact label="Source">
          <a
            href={data.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="break-all underline underline-offset-4"
          >
            {new URL(data.sourceUrl).hostname}
          </a>{' '}
          <span className="text-slate-500">(checked {formatDate(data.lastCrawledAt)})</span>
        </Fact>
      </dl>

      {programId ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-semibold">Net cost with this scholarship at</h2>
            <Select
              items={programItems}
              value={programId}
              onValueChange={(value) => setSelectedProgramId(value)}
            >
              <SelectTrigger aria-label="Program" className="w-full max-w-md bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {programItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <NetCostWidget programId={programId} scholarshipId={data.id} />
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-stone-300 bg-[#FAF9F6] p-4 text-sm text-slate-600">
          No program in the directory is linked to this scholarship yet, so a net cost cannot be
          estimated.
        </p>
      )}
    </DetailLayout>
  )
}
