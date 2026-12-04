import { formatDate } from '@/features/scholarships/format'
import {
  DocumentChecklist,
  ExternalLink,
  GUIDE_SECTION,
  GuideSteps,
} from '@/features/visa-pathways/components/visa-guide'

import type { components } from '@workspace/api-types'

export type ApplicationGuideData = components['schemas']['ApplicationGuideDto']

const ORIGIN_NOTES: Record<ApplicationGuideData['origin'], string> = {
  CURATED: 'Hướng dẫn do Cùng Du Học biên soạn từ các trang chính thức bên dưới.',
  EXTRACTED:
    'Hướng dẫn được trích tự động từ trang nguồn bên dưới, có thể thiếu hoặc chưa chính xác.',
  GENERAL:
    'Đây là quy trình thông thường theo quốc gia và bậc học, không riêng cho trường này. Yêu cầu của từng trường và từng ngành khác nhau.',
}

/** Step-by-step application guide shown on scholarship and program pages. */
export function ApplicationGuide({
  storageKey,
  guide,
}: {
  /** Browser storage key for the document checklist ticks */
  storageKey: string
  guide: ApplicationGuideData
}) {
  return (
    <>
      <section className={GUIDE_SECTION}>
        <h2 className="text-base font-semibold text-slate-900">Hướng dẫn nộp hồ sơ</h2>
        <p className="text-slate-600">{ORIGIN_NOTES[guide.origin]}</p>
        {(guide.timeline || guide.applyAt) && (
          <dl className="grid gap-4 sm:grid-cols-2">
            {guide.timeline && (
              <div>
                <dt className="text-slate-500">Lịch tuyển</dt>
                <dd className="font-medium text-slate-900">{guide.timeline}</dd>
              </div>
            )}
            {guide.applyAt && (
              <div>
                <dt className="text-slate-500">Nộp ở đâu</dt>
                <dd className="font-medium">
                  <ExternalLink href={guide.applyAt.url}>{guide.applyAt.label}</ExternalLink>
                </dd>
              </div>
            )}
          </dl>
        )}
      </section>

      <GuideSteps steps={guide.steps} />
      {guide.documents.length > 0 && (
        <DocumentChecklist storageKey={storageKey} documents={guide.documents} />
      )}

      <section className={GUIDE_SECTION}>
        <h2 className="text-base font-semibold text-slate-900">Nguồn tham khảo</h2>
        <ul className="list-disc space-y-1 pl-5">
          {guide.sources.map((source) => (
            <li key={source.url}>
              <ExternalLink href={source.url}>{source.label}</ExternalLink>
              {!source.official && (
                <span className="ml-2 rounded-full bg-stone-100 px-2 py-0.5 text-xs text-slate-600">
                  Không chính thức
                </span>
              )}
            </li>
          ))}
        </ul>
        <p className="text-slate-600">
          {guide.reviewedAt && `Đối chiếu với nguồn ngày ${formatDate(guide.reviewedAt)}. `}
          Hạn nộp, điều kiện và giấy tờ thay đổi theo từng năm: hãy kiểm tra lại trang chính thức
          trước khi nộp.
        </p>
      </section>
    </>
  )
}
