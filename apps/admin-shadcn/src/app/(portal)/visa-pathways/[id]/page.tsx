import { notFound, permanentRedirect } from 'next/navigation'

import { RelatedLinks } from '@/components/seo/related-links'
import { appPaths } from '@/config/app-paths'
import { visaDescription, visaFaq, visaTitle } from '@/features/visa-pathways/seo'
import { VisaPathwayDetailPage } from '@/features/visa-pathways/visa-pathway-detail-page'
import { SCHOLARSHIP_COUNTRIES, VISA_COUNTRIES } from '@/lib/seo/countries'
import { breadcrumbJsonLd, faqJsonLd, howToJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { getVisaPathway } from '@/lib/seo/portal-data'
import { pageMetadata } from '@/lib/seo/site'

import type { Metadata } from 'next'

type Props = PageProps<'/visa-pathways/[id]'>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const pathway = await getVisaPathway(id)
  if (!pathway) return {}

  return pageMetadata({
    title: `${visaTitle(pathway)}: điều kiện, hồ sơ và các bước nộp`,
    description: visaDescription(pathway),
    path: appPaths.visaPathways.detail.getHref(pathway.slug),
    hasOwnImage: true,
  })
}

/** `id` is the pathway's slug; the UUID links used before slugs existed redirect to it. */
export default async function Page({ params }: Props) {
  const { id } = await params
  const pathway = await getVisaPathway(id)
  if (!pathway) notFound()
  if (id !== pathway.slug) permanentRedirect(appPaths.visaPathways.detail.getHref(pathway.slug))

  const path = appPaths.visaPathways.detail.getHref(pathway.slug)
  const country = VISA_COUNTRIES.find(({ code }) => code === pathway.country)
  const scholarshipCountry = SCHOLARSHIP_COUNTRIES.find(({ code }) => code === pathway.country)
  const faq = visaFaq(pathway)

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Trang chủ', path: appPaths.home.href },
            { name: 'Lộ trình visa', path: appPaths.visaPathways.href },
            { name: visaTitle(pathway), path },
          ]),
          ...(pathway.guide
            ? [
                howToJsonLd({
                  name: `Cách xin ${visaTitle(pathway)}`,
                  description: visaDescription(pathway),
                  path,
                  steps: pathway.guide.steps,
                  supplies: pathway.guide.documents.map((document) => document.name),
                }),
              ]
            : []),
          faqJsonLd(faq),
        ]}
      />
      <VisaPathwayDetailPage id={pathway.slug} initialData={pathway} />
      <section className="mx-4 mb-6 text-slate-900">
        <h2 className="text-lg font-semibold">Câu hỏi thường gặp</h2>
        <dl className="mt-3 space-y-4">
          {faq.map((item) => (
            <div key={item.question}>
              <dt className="text-sm font-medium">{item.question}</dt>
              <dd className="mt-1 text-sm text-slate-600">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>
      <RelatedLinks
        title="Xem thêm"
        links={[
          ...(country
            ? [
                {
                  href: appPaths.visaPathways.country.getHref(country.slug),
                  label: `Visa ${country.name}`,
                },
              ]
            : []),
          ...(scholarshipCountry
            ? [
                {
                  href: appPaths.scholarships.country.getHref(scholarshipCountry.slug),
                  label: `Học bổng ${scholarshipCountry.name}`,
                },
              ]
            : []),
          { href: appPaths.visaPathways.href, label: 'Tất cả lộ trình visa' },
        ]}
      />
    </>
  )
}
