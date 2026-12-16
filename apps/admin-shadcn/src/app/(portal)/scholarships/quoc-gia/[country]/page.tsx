import { notFound } from 'next/navigation'

import { RelatedLinks } from '@/components/seo/related-links'
import { appPaths } from '@/config/app-paths'
import { ScholarshipsPage } from '@/features/scholarships/scholarships-page'
import { findCountry, SCHOLARSHIP_COUNTRIES, VISA_COUNTRIES } from '@/lib/seo/countries'
import { breadcrumbJsonLd, itemListJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { getPrograms, getScholarships } from '@/lib/seo/portal-data'
import { pageMetadata } from '@/lib/seo/site'

import type { Metadata } from 'next'

type Props = PageProps<'/scholarships/quoc-gia/[country]'>

function describe(name: string): string {
  return `Học bổng du học ${name} cho người Việt: mức hỗ trợ, hạn nộp, yêu cầu GPA và IELTS, kèm chi phí thực sau học bổng ở các chương trình tại ${name}.`
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country: slug } = await params
  const country = findCountry(SCHOLARSHIP_COUNTRIES, slug)
  if (!country) return {}

  const scholarships = await getScholarships([country.code])
  return pageMetadata({
    title: `Học bổng du học ${country.name}: hạn nộp và điều kiện`,
    description: describe(country.name),
    path: appPaths.scholarships.country.getHref(country.slug),
    // A country without any scholarship yet is a thin page
    noIndex: scholarships?.total === 0,
  })
}

export default async function Page({ params }: Props) {
  const { country: slug } = await params
  const country = findCountry(SCHOLARSHIP_COUNTRIES, slug)
  if (!country) notFound()

  const [scholarships, programs] = await Promise.all([
    getScholarships([country.code]),
    getPrograms([country.code]),
  ])
  const visaCountry = VISA_COUNTRIES.find((candidate) => candidate.code === country.code)
  const path = appPaths.scholarships.country.getHref(country.slug)

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Trang chủ', path: appPaths.home.href },
            { name: 'Học bổng', path: appPaths.scholarships.href },
            { name: country.name, path },
          ]),
          itemListJsonLd(
            `Học bổng du học ${country.name}`,
            (scholarships?.data ?? []).map((item) => ({
              name: item.title,
              path: appPaths.scholarships.detail.getHref(item.slug),
            })),
          ),
        ]}
      />
      <ScholarshipsPage
        initialScholarships={scholarships ?? undefined}
        initialPrograms={programs ?? undefined}
        initialCountryCodes={[country.code]}
        title={`Học bổng du học ${country.name}`}
        description={describe(country.name)}
      />
      <RelatedLinks
        title="Xem thêm"
        links={[
          { href: appPaths.scholarships.href, label: 'Tất cả học bổng' },
          ...(visaCountry
            ? [
                {
                  href: appPaths.visaPathways.country.getHref(visaCountry.slug),
                  label: `Lộ trình visa ${visaCountry.name}`,
                },
              ]
            : []),
        ]}
      />
    </>
  )
}
