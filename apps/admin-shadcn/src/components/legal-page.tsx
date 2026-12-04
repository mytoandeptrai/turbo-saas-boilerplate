import { CONTACT_EMAIL } from '@/lib/seo/site'

export interface LegalSection {
  heading: string
  paragraphs?: string[]
  items?: string[]
}

interface LegalPageProps {
  title: string
  intro: string
  /** ISO date the text last changed */
  updatedAt?: string
  sections: LegalSection[]
}

/** Shared layout of the text pages: about, contact, privacy policy and terms of use. */
export function LegalPage({ title, intro, updatedAt, sections }: LegalPageProps) {
  return (
    <article className="mx-auto w-full max-w-3xl space-y-8 p-4 pt-6 pb-12 text-slate-900">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight text-balance">{title}</h1>
        {updatedAt && (
          <p className="text-sm text-slate-500">
            Cập nhật lần cuối:{' '}
            <time dateTime={updatedAt}>
              {new Date(updatedAt).toLocaleDateString('vi-VN', { timeZone: 'UTC' })}
            </time>
          </p>
        )}
        <p className="text-base text-pretty text-slate-600">{intro}</p>
      </header>
      {sections.map((section) => (
        <section key={section.heading} className="space-y-3">
          <h2 className="text-xl font-semibold">{section.heading}</h2>
          {section.paragraphs?.map((paragraph) => (
            <p key={paragraph} className="text-sm leading-relaxed text-slate-700">
              {paragraph}
            </p>
          ))}
          {section.items && (
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Liên hệ</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          Mọi câu hỏi, góp ý hoặc báo thông tin sai, hãy gửi email tới{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="font-medium text-slate-900 underline underline-offset-4"
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </section>
    </article>
  )
}
