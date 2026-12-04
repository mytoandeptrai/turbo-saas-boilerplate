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
  MatchCategoryBadge,
  MatchReasons,
} from '@/features/scholarships/components/scholarship-badges'
import {
  countryName,
  DEGREE_LABELS,
  FIELD_LABELS,
  formatMoney,
  formatRequirements,
} from '@/features/scholarships/format'
import { useStudentProfile } from '@/features/scholarships/hooks/use-student-profile'
import { $api } from '@/lib/api'

import type { paths } from '@/lib/api'

type ProgramDetail =
  paths['/api/programs/{id}']['get']['responses']['200']['content']['application/json']

const SELF_FUNDED = 'self-funded'

interface ProgramDetailPageProps {
  id: string
  /** Rendered on the server, without a student profile */
  initialData?: ProgramDetail
}

export function ProgramDetailPage({ id, initialData }: ProgramDetailPageProps) {
  const { query } = useStudentProfile()
  const [selected, setSelected] = useState<string | null>(null)

  const { data, isLoading } = $api.useQuery(
    'get',
    '/api/programs/{id}',
    { params: { path: { id }, query } },
    { ...(Object.keys(query).length === 0 && { initialData }) },
  )

  if (isLoading) return <Skeleton className="m-4 h-96" />
  if (!data) return <DetailNotFound what="chương trình" />

  const scholarshipItems = [
    { value: SELF_FUNDED, label: 'Không học bổng (tự túc)' },
    ...data.scholarships.map((scholarship) => ({
      value: scholarship.id,
      label: scholarship.title,
    })),
  ]
  const scholarshipChoice = selected ?? data.scholarships[0]?.id ?? SELF_FUNDED

  return (
    <DetailLayout
      backHref={appPaths.programs.href}
      backLabel="Tất cả chương trình"
      title={data.programName}
      subtitle={`${data.universityName} · ${data.city}, ${countryName(data.countryCode)}`}
      badges={data.matchCategory && <MatchCategoryBadge category={data.matchCategory} />}
    >
      {data.matchReasons.length > 0 && (
        <section className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="mb-2 text-sm font-semibold text-slate-900">Vì sao xếp mức này</h2>
          <MatchReasons reasons={data.matchReasons} />
        </section>
      )}
      <dl className="grid gap-4 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-5">
        <Fact label="Bậc học">{DEGREE_LABELS[data.degreeLevel]}</Fact>
        {data.fieldOfStudy && <Fact label="Ngành">{FIELD_LABELS[data.fieldOfStudy]}</Fact>}
        <Fact label="Thời lượng">{data.durationMonths} tháng</Fact>
        <Fact label="Học phí / năm">{formatMoney(data.annualTuition, data.tuitionCurrency)}</Fact>
        <Fact label="Sinh hoạt phí / năm">
          {formatMoney(data.estimatedAnnualLivingCost, data.livingCostCurrency)}
        </Fact>
        <Fact label="Yêu cầu">{formatRequirements(data.eligibility) || 'Không nêu'}</Fact>
      </dl>

      {data.guide && (
        <ApplicationGuide storageKey={`program-checklist:${data.id}`} guide={data.guide} />
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-semibold">Chi phí thực với</h2>
          <Select
            items={scholarshipItems}
            value={scholarshipChoice}
            onValueChange={(value) => setSelected(value)}
          >
            <SelectTrigger aria-label="Học bổng" className="w-full max-w-md bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {scholarshipItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <NetCostWidget
          programId={data.id}
          scholarshipId={scholarshipChoice === SELF_FUNDED ? undefined : scholarshipChoice}
        />
      </div>
    </DetailLayout>
  )
}
