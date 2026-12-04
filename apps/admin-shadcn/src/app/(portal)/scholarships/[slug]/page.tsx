import { notFound } from 'next/navigation'

import { RelatedLinks } from '@/components/seo/related-links'
import { appPaths } from '@/config/app-paths'
import {
  countryName,
  DEGREE_LABELS,
  formatDate,
  FUNDING_LABELS,
} from '@/features/scholarships/format'
import { ScholarshipDetailPage } from '@/features/scholarships/scholarship-detail-page'
import { SCHOLARSHIP_COUNTRIES, VISA_COUNTRIES } from '@/lib/seo/countries'
import { breadcrumbJsonLd, howToJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { getScholarship } from '@/lib/seo/portal-data'
import { pageMetadata } from '@/lib/seo/site'

import type { Metadata } from 'next'

type Props = PageProps<'/scholarships/[slug]'>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const scholarship = await getScholarship(slug)
  if (!scholarship) return {}

  const country = countryName(scholarship.countryCode)
  const degrees = scholarship.degreeLevels.map((level) => DEGREE_LABELS[level]).join(', ')
  const facts = [
    `Học bổng ${FUNDING_LABELS[scholarship.fundingType].toLowerCase()} tại ${country}`,
    degrees && `bậc ${degrees.toLowerCase()}`,
    scholarship.deadline && `hạn nộp ${formatDate(scholarship.deadline)}`,
  ].filter(Boolean)

  return pageMetadata({
    title: `${scholarship.title}: học bổng ${country}`,
    description: `${facts.join(', ')}. ${scholarship.description ?? ''}`,
    path: appPaths.scholarships.detail.getHref(scholarship.slug),
    hasOwnImage: true,
  })
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  const scholarship = await getScholarship(slug)
  if (!scholarship) notFound()

  const country = SCHOLARSHIP_COUNTRIES.find(({ code }) => code === scholarship.countryCode)
  const visaCountry = VISA_COUNTRIES.find(({ code }) => code === scholarship.countryCode)

  const path = appPaths.scholarships.detail.getHref(scholarship.slug)

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Trang chủ', path: appPaths.home.href },
            { name: 'Học bổng', path: appPaths.scholarships.href },
            { name: scholarship.title, path },
          ]),
          ...(scholarship.guide
            ? [
                howToJsonLd({
                  name: `Cách nộp hồ sơ ${scholarship.title}`,
                  description:
                    scholarship.guide.timeline ?? `Các bước nộp hồ sơ ${scholarship.title}.`,
                  path,
                  steps: scholarship.guide.steps,
                  supplies: scholarship.guide.documents.map((document) => document.name),
                }),
              ]
            : []),
        ]}
      />
      <ScholarshipDetailPage slug={slug} initialData={scholarship} />
      <RelatedLinks
        title="Xem thêm"
        links={[
          ...(country
            ? [
                {
                  href: appPaths.scholarships.country.getHref(country.slug),
                  label: `Học bổng ${country.name}`,
                },
              ]
            : []),
          ...(visaCountry
            ? [
                {
                  href: appPaths.visaPathways.country.getHref(visaCountry.slug),
                  label: `Lộ trình visa ${visaCountry.name}`,
                },
              ]
            : []),
          { href: appPaths.scholarships.href, label: 'Tất cả học bổng' },
        ]}
      />
    </>
  )
}
