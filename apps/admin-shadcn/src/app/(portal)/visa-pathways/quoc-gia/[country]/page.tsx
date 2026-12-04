import { notFound } from 'next/navigation'

import { RelatedLinks } from '@/components/seo/related-links'
import { appPaths } from '@/config/app-paths'
import { visaTitle } from '@/features/visa-pathways/seo'
import { VisaPathwaysPage } from '@/features/visa-pathways/visa-pathways-page'
import { findCountry, SCHOLARSHIP_COUNTRIES, VISA_COUNTRIES } from '@/lib/seo/countries'
import { breadcrumbJsonLd, itemListJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { getVisaPathways } from '@/lib/seo/portal-data'
import { pageMetadata } from '@/lib/seo/site'

import type { Metadata } from 'next'

type Props = PageProps<'/visa-pathways/quoc-gia/[country]'>

function describe(name: string): string {
  return `Các lộ trình visa làm việc, working holiday và tìm việc tại ${name} cho người Việt: điều kiện, chứng minh tài chính, số suất và hướng dẫn nộp hồ sơ từng bước.`
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country: slug } = await params
  const country = findCountry(VISA_COUNTRIES, slug)
  if (!country) return {}

  const pathways = await getVisaPathways([country.code])
  return pageMetadata({
    title: `Visa làm việc ${country.name}: điều kiện và hướng dẫn nộp hồ sơ`,
    description: describe(country.name),
    path: appPaths.visaPathways.country.getHref(country.slug),
    // A country without any pathway yet is a thin page
    noIndex: pathways?.total === 0,
  })
}

export default async function Page({ params }: Props) {
  const { country: slug } = await params
  const country = findCountry(VISA_COUNTRIES, slug)
  if (!country) notFound()

  const pathways = await getVisaPathways([country.code])
  const scholarshipCountry = SCHOLARSHIP_COUNTRIES.find(({ code }) => code === country.code)
  const path = appPaths.visaPathways.country.getHref(country.slug)

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Trang chủ', path: appPaths.home.href },
            { name: 'Lộ trình visa', path: appPaths.visaPathways.href },
            { name: country.name, path },
          ]),
          itemListJsonLd(
            `Lộ trình visa ${country.name}`,
            (pathways?.data ?? []).map((pathway) => ({
              name: visaTitle(pathway),
              path: appPaths.visaPathways.detail.getHref(pathway.slug),
            })),
          ),
        ]}
      />
      <VisaPathwaysPage
        initialData={pathways ?? undefined}
        initialCountries={[country.code]}
        title={`Lộ trình visa ${country.name}`}
        description={describe(country.name)}
      />
      <RelatedLinks
        title="Xem thêm"
        links={[
          { href: appPaths.visaPathways.href, label: 'Tất cả lộ trình visa' },
          ...(scholarshipCountry
            ? [
                {
                  href: appPaths.scholarships.country.getHref(scholarshipCountry.slug),
                  label: `Học bổng ${scholarshipCountry.name}`,
                },
              ]
            : []),
        ]}
      />
    </>
  )
}
