import { RelatedLinks } from '@/components/seo/related-links'
import { appPaths } from '@/config/app-paths'
import { ScholarshipsPage } from '@/features/scholarships/scholarships-page'
import { SCHOLARSHIP_COUNTRIES } from '@/lib/seo/countries'
import { breadcrumbJsonLd, itemListJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { getPrograms, getScholarships } from '@/lib/seo/portal-data'
import { pageMetadata } from '@/lib/seo/site'

import type { Metadata } from 'next'

const DESCRIPTION =
  'Danh sách học bổng du học cho người Việt: mức hỗ trợ, hạn nộp, yêu cầu GPA và IELTS, kèm chi phí thực phải trả sau học bổng ở từng chương trình.'

export const metadata: Metadata = pageMetadata({
  title: 'Học bổng du học: hạn nộp, điều kiện và chi phí thực',
  description: DESCRIPTION,
  path: appPaths.scholarships.href,
})

export default async function Page({ searchParams }: PageProps<'/scholarships'>) {
  const [{ view }, scholarships, programs] = await Promise.all([
    searchParams,
    getScholarships(),
    getPrograms(),
  ])

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Trang chủ', path: appPaths.home.href },
            { name: 'Học bổng', path: appPaths.scholarships.href },
          ]),
          itemListJsonLd(
            'Học bổng du học',
            (scholarships?.data ?? []).map((item) => ({
              name: item.title,
              path: appPaths.scholarships.detail.getHref(item.slug),
            })),
          ),
        ]}
      />
      <ScholarshipsPage
        initialView={view === 'programs' ? 'programs' : 'scholarships'}
        initialScholarships={scholarships ?? undefined}
        initialPrograms={programs ?? undefined}
      />
      <RelatedLinks
        title="Học bổng theo quốc gia"
        links={SCHOLARSHIP_COUNTRIES.map((country) => ({
          href: appPaths.scholarships.country.getHref(country.slug),
          label: `Học bổng ${country.name}`,
        }))}
      />
    </>
  )
}
