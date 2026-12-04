import { Button } from '@workspace/ui/components/button'
import Link from 'next/link'

import { appPaths } from '@/config/app-paths'
import { countryName, formatDate, FUNDING_LABELS } from '@/features/scholarships/format'
import { CATEGORY_LABELS, quotaStatus } from '@/features/visa-pathways/format'
import { SCHOLARSHIP_COUNTRIES, VISA_COUNTRIES } from '@/lib/seo/countries'
import { faqJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { getAllScholarships, getVisaPathways } from '@/lib/seo/portal-data'
import { pageMetadata, SITE_DESCRIPTION, SITE_NAME } from '@/lib/seo/site'

import type { Metadata } from 'next'

export const metadata: Metadata = {
  ...pageMetadata({
    title: `${SITE_NAME}: học bổng, chi phí thực và lộ trình visa`,
    description: SITE_DESCRIPTION,
    path: appPaths.home.href,
  }),
  // The root layout's template would append the site name a second time
  title: { absolute: `${SITE_NAME}: học bổng, chi phí thực và lộ trình visa` },
}

const DAY_MS = 24 * 60 * 60 * 1000

const FAQ = [
  {
    question: `${SITE_NAME} lấy dữ liệu từ đâu?`,
    answer:
      'Học bổng và lộ trình visa được thu thập từ trang của chính phủ, trường đại học và các tổ chức cấp học bổng. Mỗi mục đều kèm đường dẫn tới nguồn gốc để bạn tự đối chiếu.',
  },
  {
    question: 'Chi phí thực sau học bổng được tính thế nào?',
    answer:
      'Chi phí thực bằng học phí cộng sinh hoạt phí ước tính của chương trình, trừ phần học bổng chi trả (miễn học phí, trợ cấp hằng tháng, chỗ ở). Kết quả hiện song song bằng tiền gốc và quy đổi sang VND.',
  },
  {
    question: 'Thông tin ở đây có thay cho tư vấn pháp lý không?',
    answer:
      'Không. Nội dung chỉ để tham khảo, không phải tư vấn pháp lý hay tài chính và không bảo đảm kết quả xét duyệt. Hãy kiểm tra lại trên trang chính thức trước khi nộp hồ sơ.',
  },
]

const SECTION_LINK = 'text-sm text-slate-600 underline underline-offset-4 hover:text-slate-900'
const CARD = 'rounded-lg border border-stone-200 p-4 hover:border-stone-400'

export default async function Page() {
  const [scholarships, pathways] = await Promise.all([getAllScholarships(), getVisaPathways()])
  // The list is sorted by deadline, oldest first, so expired awards would otherwise lead it
  const now = Date.now()
  const upcoming = (scholarships ?? [])
    // The deadline day itself is still open, as in the API's application status
    .filter((item) => item.deadline && Date.parse(item.deadline) + DAY_MS > now)
    .slice(0, 6)

  return (
    <div className="flex flex-col gap-12 p-4 pt-6 pb-12 text-slate-900">
      <JsonLd data={faqJsonLd(FAQ)} />

      <section className="max-w-3xl space-y-4">
        <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          Học bổng, chi phí thực và lộ trình visa cho người Việt
        </h1>
        <p className="text-base text-pretty text-slate-600">{SITE_DESCRIPTION}</p>
        <div className="flex flex-wrap gap-3">
          <Button render={<Link href={appPaths.scholarships.href} />} nativeButton={false}>
            Tra cứu học bổng
          </Button>
          <Button
            render={<Link href={appPaths.visaPathways.href} />}
            nativeButton={false}
            variant="outline"
          >
            Xem lộ trình visa
          </Button>
        </div>
      </section>

      {scholarships && upcoming.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-semibold">Học bổng sắp đến hạn nộp</h2>
            <Link href={appPaths.scholarships.href} className={SECTION_LINK}>
              Xem tất cả {scholarships.length} học bổng
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((scholarship) => (
              <li key={scholarship.id}>
                <Link
                  href={appPaths.scholarships.detail.getHref(scholarship.slug)}
                  className={`block h-full ${CARD}`}
                >
                  <h3 className="text-sm font-semibold">{scholarship.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {countryName(scholarship.countryCode)} ·{' '}
                    {FUNDING_LABELS[scholarship.fundingType]}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Hạn nộp: {formatDate(scholarship.deadline)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {pathways && pathways.data.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-semibold">Hướng dẫn xin visa từng bước</h2>
            <Link href={appPaths.visaPathways.href} className={SECTION_LINK}>
              Xem tất cả lộ trình visa
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pathways.data.map((pathway) => (
              <li key={pathway.id}>
                <Link
                  href={appPaths.visaPathways.detail.getHref(pathway.slug)}
                  className={`block h-full ${CARD}`}
                >
                  <h3 className="text-sm font-semibold">
                    {countryName(pathway.country)}: {pathway.visaSubclass}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">{CATEGORY_LABELS[pathway.category]}</p>
                  <p className="mt-1 text-xs text-slate-500">{quotaStatus(pathway).label}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-8 sm:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">Học bổng theo quốc gia</h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {SCHOLARSHIP_COUNTRIES.map((country) => (
              <li key={country.code}>
                <Link
                  href={appPaths.scholarships.country.getHref(country.slug)}
                  className={SECTION_LINK}
                >
                  Học bổng {country.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">Visa theo quốc gia</h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {VISA_COUNTRIES.map((country) => (
              <li key={country.code}>
                <Link
                  href={appPaths.visaPathways.country.getHref(country.slug)}
                  className={SECTION_LINK}
                >
                  Visa {country.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="max-w-3xl space-y-4">
        <h2 className="text-xl font-semibold">Câu hỏi thường gặp</h2>
        <dl className="space-y-4">
          {FAQ.map((item) => (
            <div key={item.question}>
              <dt className="text-sm font-medium">{item.question}</dt>
              <dd className="mt-1 text-sm text-slate-600">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
