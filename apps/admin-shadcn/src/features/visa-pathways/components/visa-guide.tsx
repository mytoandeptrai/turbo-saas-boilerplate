'use client'

import { Checkbox } from '@workspace/ui/components/checkbox'
import { useEffect, useState } from 'react'

import { formatDate } from '@/features/scholarships/format'

import type { VisaPathway } from '@/features/visa-pathways/format'

type Guide = NonNullable<VisaPathway['guide']>

export const GUIDE_SECTION =
  'space-y-4 rounded-xl border border-stone-200 bg-white p-5 text-sm text-slate-700'
const LINK = 'text-slate-900 underline underline-offset-4 hover:text-slate-600'

export function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={LINK}>
      {children}
    </a>
  )
}

function readTicked(storageKey: string): string[] {
  try {
    const stored: unknown = JSON.parse(globalThis.localStorage?.getItem(storageKey) ?? '[]')
    return Array.isArray(stored) ? stored.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

export function GuideSteps({ steps }: { steps: Guide['steps'] }) {
  return (
    <section className={GUIDE_SECTION}>
      <h2 className="text-base font-semibold text-slate-900">Các bước thực hiện</h2>
      <ol className="space-y-6">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
              {index + 1}
            </span>
            <div className="min-w-0 space-y-2">
              <h3 className="font-semibold text-slate-900">{step.title}</h3>
              <p>{step.detail}</p>
              {(step.duration || step.cost) && (
                <dl className="space-y-1 text-slate-600">
                  {step.duration && (
                    <div>
                      <dt className="inline font-medium text-slate-900">Thời gian: </dt>
                      <dd className="inline">{step.duration}</dd>
                    </div>
                  )}
                  {step.cost && (
                    <div>
                      <dt className="inline font-medium text-slate-900">Chi phí: </dt>
                      <dd className="inline">{step.cost}</dd>
                    </div>
                  )}
                </dl>
              )}
              {step.tips.length > 0 && (
                <ul className="list-disc space-y-1 rounded-lg bg-[#FAF9F6] py-3 pr-3 pl-7">
                  {step.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              )}
              {step.link && <ExternalLink href={step.link.url}>{step.link.label}</ExternalLink>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function DocumentChecklist({
  storageKey,
  documents,
}: {
  /** Browser storage key the ticks are kept under */
  storageKey: string
  documents: Guide['documents']
}) {
  const [ticked, setTicked] = useState<string[]>([])

  // Stored ticks are read after hydration: the server render has none to match
  useEffect(() => {
    setTicked(readTicked(storageKey))
  }, [storageKey])

  function toggle(name: string, checked: boolean) {
    const next = checked ? [...ticked, name] : ticked.filter((item) => item !== name)
    setTicked(next)
    try {
      globalThis.localStorage?.setItem(storageKey, JSON.stringify(next))
    } catch {
      // Private browsing can refuse storage; the ticks then last for this visit only
    }
  }

  const done = documents.filter((document) => ticked.includes(document.name)).length

  return (
    <section className={GUIDE_SECTION}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900">Giấy tờ cần chuẩn bị</h2>
        <p className="text-slate-500">
          Đã có {done}/{documents.length}
        </p>
      </div>
      <ul className="space-y-3">
        {documents.map((document) => (
          <li key={document.name}>
            <label className="flex cursor-pointer items-start gap-3">
              <Checkbox
                className="mt-0.5"
                checked={ticked.includes(document.name)}
                onCheckedChange={(checked) => toggle(document.name, checked === true)}
              />
              <span>
                <span className="font-medium text-slate-900">{document.name}</span>
                {!document.required && (
                  <span className="ml-2 rounded-full bg-stone-100 px-2 py-0.5 text-xs text-slate-600">
                    Tuỳ trường hợp
                  </span>
                )}
                {document.note && <span className="block text-slate-600">{document.note}</span>}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <p className="text-xs text-slate-500">Danh sách đã tick chỉ lưu trên trình duyệt này.</p>
    </section>
  )
}

function Forms({ forms }: { forms: Guide['forms'] }) {
  return (
    <section className={GUIDE_SECTION}>
      <h2 className="text-base font-semibold text-slate-900">Form cần điền và cách điền</h2>
      {forms.map((form) => (
        <div key={form.name} className="space-y-3 rounded-lg border border-stone-200 p-4">
          <div className="space-y-1">
            <h3 className="font-semibold text-slate-900">{form.name}</h3>
            <p className="text-slate-600">Điền tại: {form.where}</p>
            {form.url && <ExternalLink href={form.url}>Mở trang điền form</ExternalLink>}
          </div>
          <dl className="space-y-3">
            {form.sections.map((section) => (
              <div key={section.section}>
                <dt className="font-medium text-slate-900">{section.section}</dt>
                <dd>{section.guidance}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </section>
  )
}

export function VisaGuide({ pathwayId, guide }: { pathwayId: string; guide: Guide }) {
  return (
    <>
      {(guide.fee || guide.processingTime) && (
        <dl className="grid gap-4 rounded-xl border border-stone-200 bg-white p-5 text-sm sm:grid-cols-2">
          {guide.fee && (
            <div>
              <dt className="text-slate-500">Lệ phí chính phủ</dt>
              <dd className="font-medium text-slate-900">{guide.fee}</dd>
            </div>
          )}
          {guide.processingTime && (
            <div>
              <dt className="text-slate-500">Thời gian xử lý</dt>
              <dd className="font-medium text-slate-900">{guide.processingTime}</dd>
            </div>
          )}
        </dl>
      )}

      <GuideSteps steps={guide.steps} />
      {guide.documents.length > 0 && (
        <DocumentChecklist storageKey={`visa-checklist:${pathwayId}`} documents={guide.documents} />
      )}
      {guide.forms.length > 0 && <Forms forms={guide.forms} />}

      <section className={GUIDE_SECTION}>
        <h2 className="text-base font-semibold text-slate-900">Nguồn tham khảo</h2>
        <ul className="list-disc space-y-1 pl-5">
          {guide.sources.map((source) => (
            <li key={source.url}>
              <ExternalLink href={source.url}>{source.label}</ExternalLink>
            </li>
          ))}
        </ul>
        <p className="text-slate-600">
          Hướng dẫn được đối chiếu với các nguồn trên ngày {formatDate(guide.reviewedAt)}. Lệ phí,
          hạn nộp và giấy tờ có thể thay đổi: hãy kiểm tra lại trang chính thức trước khi nộp. Nội
          dung này chỉ để tham khảo, không phải tư vấn pháp lý.
        </p>
      </section>
    </>
  )
}
