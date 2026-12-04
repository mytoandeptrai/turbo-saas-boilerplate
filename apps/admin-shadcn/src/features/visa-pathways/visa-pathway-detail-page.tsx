'use client'

import { Skeleton } from '@workspace/ui/components/skeleton'

import { appPaths } from '@/config/app-paths'
import { DetailLayout, Fact } from '@/features/scholarships/components/detail-layout'
import { countryName, formatDate } from '@/features/scholarships/format'
import { FinancialProof } from '@/features/visa-pathways/components/financial-proof'
import { CategoryBadge, QuotaStatusBadge } from '@/features/visa-pathways/components/visa-badges'
import { VisaGuide } from '@/features/visa-pathways/components/visa-guide'
import { formatAgeRange, parseSummary } from '@/features/visa-pathways/format'
import { $api } from '@/lib/api'

import type { VisaPathway } from '@/features/visa-pathways/format'

const HYPE_CHECKS = [
  'Không công ty tư vấn nào bảo đảm được visa, suất bốc thăm hay lời mời làm việc: quyền quyết định thuộc về chính phủ.',
  'Tiền chứng minh tài chính phải là tiền của chính bạn, giữ đúng cách cơ quan yêu cầu. Tiền vay để “làm đẹp sổ” là căn cứ để bị từ chối.',
  'Lệ phí chính phủ được công bố trên trang chính thức. Mọi khoản cao hơn là phí dịch vụ mà bạn có quyền từ chối.',
]

interface VisaPathwayDetailPageProps {
  id: string
  /** Rendered on the server so the guide is in the HTML search engines read */
  initialData?: VisaPathway
}

export function VisaPathwayDetailPage({ id, initialData }: VisaPathwayDetailPageProps) {
  const { data, isLoading } = $api.useQuery(
    'get',
    '/api/v1/visa-pathways/{id}',
    { params: { path: { id } } },
    { initialData },
  )

  if (isLoading) return <Skeleton className="m-4 h-96" />
  if (!data) {
    return <p className="p-4 pt-0 text-sm text-slate-600">Không tìm thấy lộ trình visa này.</p>
  }

  // The guide replaces the short steps written into the summary
  const summary = parseSummary(data.summaryMd).filter(
    (block) => !data.guide || block.kind === 'paragraph',
  )
  const hasWrittenSteps = summary.some((block) => block.kind === 'steps')

  return (
    <DetailLayout
      backHref={appPaths.visaPathways.href}
      backLabel="Lộ trình visa"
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
        <Fact label="Độ tuổi">{formatAgeRange(data.minAge, data.maxAge)}</Fact>
        <Fact label="Học vấn tối thiểu">{data.educationMin ?? 'Không nêu'}</Fact>
        <Fact label="Tiếng Anh">{data.englishRequirement ?? 'Không nêu'}</Fact>
        <Fact label="Chứng minh tài chính">
          <FinancialProof pathway={data} />
        </Fact>
        <Fact label="Số suất mỗi năm">
          {data.quotaPerYear === null
            ? 'Không nêu giới hạn'
            : data.quotaPerYear.toLocaleString('en-US')}
        </Fact>
        <Fact label="Cập nhật lần cuối">{formatDate(data.updatedAt)}</Fact>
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
        {!data.guide && !hasWrittenSteps && data.processingSteps.length > 0 && (
          <>
            <h2 className="pt-2 font-semibold text-slate-900">Các bước thực tế</h2>
            <ol className="list-decimal space-y-1 pl-5">
              {data.processingSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </>
        )}
      </section>

      {data.guide && <VisaGuide pathwayId={data.id} guide={data.guide} />}

      <section className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <h2 className="font-semibold">Trước khi trả tiền cho công ty tư vấn</h2>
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
        Xem trang chính thức của chính phủ
      </a>
    </DetailLayout>
  )
}
