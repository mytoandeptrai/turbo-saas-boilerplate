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
import { ApplicationGuide } from '@/features/scholarships/components/application-guide'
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
  MatchReasons,
} from '@/features/scholarships/components/scholarship-badges'
import {
  countryName,
  DEGREE_LABELS,
  formatFields,
  formatDate,
  formatMoney,
  formatRequirements,
  PROVIDER_LABELS,
  SEMESTER_LABELS,
} from '@/features/scholarships/format'
import { useStudentProfile } from '@/features/scholarships/hooks/use-student-profile'
import { $api } from '@/lib/api'

import type { paths } from '@/lib/api'

type ScholarshipDetail =
  paths['/api/scholarships/{slug}']['get']['responses']['200']['content']['application/json']

interface ScholarshipDetailPageProps {
  slug: string
  /** Rendered on the server, without a student profile */
  initialData?: ScholarshipDetail
}

export function ScholarshipDetailPage({ slug, initialData }: ScholarshipDetailPageProps) {
  const { query } = useStudentProfile()
  const [selectedProgramId, setSelectedProgramId] = useState<string | null>(null)

  const { data, isLoading } = $api.useQuery(
    'get',
    '/api/scholarships/{slug}',
    { params: { path: { slug }, query } },
    // A profile changes the match category, so the server copy only fits without one
    { ...(Object.keys(query).length === 0 && { initialData }) },
  )

  if (isLoading) return <Skeleton className="m-4 h-96" />
  if (!data) return <DetailNotFound what="học bổng" />

  const programId = selectedProgramId ?? data.programs[0]?.id
  const programItems = data.programs.map((program) => ({
    value: program.id,
    label: `${program.programName} — ${program.universityName}`,
  }))
  const covered = [
    data.coversTuition &&
      `Học phí (${data.tuitionCoveragePercent}%${
        typeof data.annualTuitionWaiverCap === 'number'
          ? `, tối đa ${formatMoney(data.annualTuitionWaiverCap, data.currency)} / năm`
          : ''
      })`,
    data.coversAccommodation && 'Chỗ ở',
    data.coversHealthInsurance && 'Bảo hiểm y tế',
    data.coversAirfare && 'Vé máy bay',
  ].filter(Boolean)

  // Degrees without their own rate are paid the standard stipend
  const stipendOverrides = data.monthlyStipendByDegree ?? {}
  const overriddenLevels = (Object.keys(DEGREE_LABELS) as (keyof typeof DEGREE_LABELS)[]).filter(
    (level) => stipendOverrides[level] !== undefined,
  )
  const stipendsByDegree =
    overriddenLevels.length === 0
      ? []
      : (data.degreeLevels.length > 0 ? data.degreeLevels : overriddenLevels).flatMap((level) => {
          const amount = stipendOverrides[level] ?? data.monthlyStipendAmount
          return amount === null
            ? []
            : `${DEGREE_LABELS[level]}: ${formatMoney(amount, data.currency)}`
        })
  // With no degree list, any other degree is still paid the standard stipend
  if (
    stipendsByDegree.length > 0 &&
    data.degreeLevels.length === 0 &&
    data.monthlyStipendAmount !== null
  ) {
    stipendsByDegree.push(`Bậc khác: ${formatMoney(data.monthlyStipendAmount, data.currency)}`)
  }

  return (
    <DetailLayout
      backHref={appPaths.scholarships.href}
      backLabel="Tất cả học bổng"
      title={data.title}
      subtitle={data.description ?? `Học bổng tại ${countryName(data.countryCode)}`}
      badges={
        <>
          <FundingTypeBadge fundingType={data.fundingType} />
          <ApplicationStatusBadge status={data.applicationStatus} />
          {data.matchCategory && <MatchCategoryBadge category={data.matchCategory} />}
        </>
      }
    >
      {data.matchReasons.length > 0 && (
        <section className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="mb-2 text-sm font-semibold text-slate-900">Vì sao xếp mức này</h2>
          <MatchReasons reasons={data.matchReasons} />
        </section>
      )}
      <dl className="grid gap-4 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
        <Fact label="Điểm đến">{countryName(data.countryCode)}</Fact>
        <Fact label="Đơn vị cấp">{PROVIDER_LABELS[data.provider]}</Fact>
        <Fact label="Bậc học">
          {data.degreeLevels.map((level) => DEGREE_LABELS[level]).join(', ') || 'Không nêu'}
        </Fact>
        <Fact label="Ngành học">{formatFields(data.fieldsOfStudy)}</Fact>
        <Fact label="Sinh hoạt phí / tháng">
          {stipendsByDegree.length > 0
            ? stipendsByDegree.join(' · ')
            : data.monthlyStipendAmount === null
              ? 'Không nêu'
              : formatMoney(data.monthlyStipendAmount, data.currency)}
        </Fact>
        <Fact label="Bao gồm">{covered.join(', ') || 'Không nêu'}</Fact>
        <Fact label="Thời gian nộp hồ sơ">
          {formatDate(data.applicationStart)} → {formatDate(data.deadline)}
        </Fact>
        <Fact label="Kỳ nhập học">
          {[data.intakeSemester && SEMESTER_LABELS[data.intakeSemester], data.intakeYear]
            .filter(Boolean)
            .join(' ') || 'Không nêu'}
        </Fact>
        <Fact label="Yêu cầu">
          {[formatRequirements(data.eligibility), data.requiresNomination && 'Cần được đề cử']
            .filter(Boolean)
            .join(' · ') || 'Không nêu'}
        </Fact>
        <Fact label="Nguồn">
          <a
            href={data.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="break-all underline underline-offset-4"
          >
            {new URL(data.sourceUrl).hostname}
          </a>{' '}
          <span className="text-slate-500">(kiểm tra ngày {formatDate(data.lastCrawledAt)})</span>
        </Fact>
      </dl>

      {data.guide && (
        <ApplicationGuide storageKey={`scholarship-checklist:${data.id}`} guide={data.guide} />
      )}

      {programId ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-semibold">Chi phí thực với học bổng này tại</h2>
            <Select
              items={programItems}
              value={programId}
              onValueChange={(value) => setSelectedProgramId(value)}
            >
              <SelectTrigger aria-label="Chương trình" className="w-full max-w-md bg-white">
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
          Chưa có chương trình nào trong danh mục gắn với học bổng này nên chưa ước tính được chi
          phí thực.
        </p>
      )}
    </DetailLayout>
  )
}
