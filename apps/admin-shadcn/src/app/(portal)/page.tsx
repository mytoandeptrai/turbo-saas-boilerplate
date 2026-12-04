import { Button } from '@workspace/ui/components/button'
import {
  CalculatorIcon,
  ClipboardListIcon,
  PlaneIcon,
  SearchIcon,
  UserRoundSearchIcon,
} from 'lucide-react'
import Link from 'next/link'

import { appPaths } from '@/config/app-paths'
import { countryName, formatDate, FUNDING_LABELS } from '@/features/scholarships/format'
import { CATEGORY_LABELS, quotaStatus } from '@/features/visa-pathways/format'
import { SCHOLARSHIP_COUNTRIES, VISA_COUNTRIES } from '@/lib/seo/countries'
import { faqJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { getAllPrograms, getAllScholarships, getVisaPathways } from '@/lib/seo/portal-data'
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

const FEATURES = [
  {
    icon: SearchIcon,
    title: 'Tra cứu học bổng và chương trình',
    body: 'Lọc theo quốc gia, bậc học, ngành học và hạn nộp. Mỗi mục có đường dẫn về nguồn gốc.',
    href: appPaths.scholarships.href,
    cta: 'Xem học bổng',
  },
  {
    icon: UserRoundSearchIcon,
    title: 'So khớp với hồ sơ của bạn',
    body: 'Nhập GPA, IELTS hoặc TOEFL và số năm kinh nghiệm để biết bạn đạt, gần đạt hay còn thiếu điều kiện nào.',
    href: appPaths.scholarships.href,
    cta: 'So khớp hồ sơ',
  },
  {
    icon: CalculatorIcon,
    title: 'Chi phí thực sau học bổng',
    body: 'Học phí cộng sinh hoạt phí, trừ phần học bổng chi trả, quy đổi sang VND.',
    href: appPaths.programs.href,
    cta: 'Xem chương trình',
  },
  {
    icon: ClipboardListIcon,
    title: 'Hướng dẫn nộp hồ sơ từng bước',
    body: 'Các bước, mốc thời gian, nơi nộp và danh sách giấy tờ đánh dấu được cho từng học bổng.',
    href: appPaths.scholarships.href,
    cta: 'Xem hướng dẫn',
  },
  {
    icon: PlaneIcon,
    title: 'Lộ trình visa',
    body: 'Điều kiện, lệ phí, hạn ngạch và cách điền form cho visa làm việc, visa sau tốt nghiệp.',
    href: appPaths.visaPathways.href,
    cta: 'Xem lộ trình visa',
  },
]

const STEPS = [
  {
    title: 'Chọn điểm đến và ngành học',
    body: 'Lọc học bổng và chương trình theo quốc gia, bậc học và ngành bạn muốn theo.',
  },
  {
    title: 'So khớp hồ sơ và xem chi phí',
    body: 'Nhập hồ sơ để thấy mức phù hợp kèm lý do, rồi so chi phí thực giữa các lựa chọn.',
  },
  {
    title: 'Làm theo hướng dẫn nộp',
    body: 'Chuẩn bị giấy tờ theo danh sách, nộp đúng cổng và đúng hạn, rồi xem lộ trình visa.',
  },
]

const SECTION_LINK = 'text-sm text-slate-600 underline underline-offset-4 hover:text-slate-900'
const CARD = 'rounded-lg border border-stone-200 p-4 hover:border-stone-400'

export default async function Page() {
  const [scholarships, programs, pathways] = await Promise.all([
    getAllScholarships(),
    getAllPrograms(),
    getVisaPathways(),
  ])
  const stats = [
    { value: scholarships?.length, label: 'học bổng' },
    { value: programs?.length, label: 'chương trình đại học' },
    { value: pathways?.data.length, label: 'lộ trình visa' },
    {
      value: new Set(scholarships?.map((item) => item.countryCode)).size,
      label: 'quốc gia',
    },
  ].filter((stat) => (stat.value ?? 0) > 0)
  // The list is sorted by deadline, oldest first, so expired awards would otherwise lead it
  const now = Date.now()
  const upcoming = (scholarships ?? [])
    // The deadline day itself is still open, as in the API's application status
    .filter((item) => item.deadline && Date.parse(item.deadline) + DAY_MS > now)
    .slice(0, 6)

  return (
    <div className="flex flex-col gap-12 p-4 pt-6 pb-12 text-slate-900">
      <JsonLd data={faqJsonLd(FAQ)} />

      <section className="space-y-5 rounded-2xl border border-stone-200 bg-[#FAF9F6] p-6 sm:p-10">
        <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-balance sm:text-5xl">
          Học bổng, chi phí thực và lộ trình visa cho người Việt
        </h1>
        <p className="max-w-2xl text-base text-pretty text-slate-600 sm:text-lg">
          {SITE_DESCRIPTION}
        </p>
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
        {stats.length > 0 && (
          <dl className="flex flex-wrap gap-x-10 gap-y-4 border-t border-stone-200 pt-5">
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse">
                <dt className="text-sm text-slate-600">{stat.label}</dt>
                <dd className="text-2xl font-bold tabular-nums">{stat.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Bạn làm được gì ở đây</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <li
              key={feature.title}
              className="flex flex-col rounded-lg border border-stone-200 p-5"
            >
              <feature.icon className="size-5 text-slate-700" aria-hidden />
              <h3 className="mt-3 text-sm font-semibold">{feature.title}</h3>
              <p className="mt-1 flex-1 text-sm text-slate-600">{feature.body}</p>
              <Link href={feature.href} className={`mt-3 ${SECTION_LINK}`}>
                {feature.cta}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Bắt đầu trong ba bước</h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-lg border border-stone-200 p-5">
              <span className="flex size-7 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                {index + 1}
              </span>
              <h3 className="mt-3 text-sm font-semibold">{step.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{step.body}</p>
            </li>
          ))}
        </ol>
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
