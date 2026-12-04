import { notFound } from 'next/navigation'

import { RelatedLinks } from '@/components/seo/related-links'
import { appPaths } from '@/config/app-paths'
import { countryName, DEGREE_LABELS, formatMoney } from '@/features/scholarships/format'
import { ProgramDetailPage } from '@/features/scholarships/program-detail-page'
import { SCHOLARSHIP_COUNTRIES } from '@/lib/seo/countries'
import { breadcrumbJsonLd, howToJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { getProgram } from '@/lib/seo/portal-data'
import { pageMetadata } from '@/lib/seo/site'

import type { Metadata } from 'next'

type Props = PageProps<'/programs/[id]'>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const program = await getProgram(id)
  if (!program) return {}

  const tuition = formatMoney(program.annualTuition, program.tuitionCurrency)
  const living = formatMoney(program.estimatedAnnualLivingCost, program.livingCostCurrency)
  return pageMetadata({
    title: `${program.programName} tại ${program.universityName}: học phí và học bổng`,
    description: `Chương trình ${DEGREE_LABELS[program.degreeLevel].toLowerCase()} ${program.programName} tại ${program.universityName}, ${program.city}, ${countryName(program.countryCode)}. Học phí ${tuition}/năm, sinh hoạt phí ước tính ${living}/năm, kèm các học bổng áp dụng được và chi phí thực sau học bổng.`,
    path: appPaths.programs.detail.getHref(program.id),
  })
}

export default async function Page({ params }: Props) {
  const { id } = await params
  const program = await getProgram(id)
  if (!program) notFound()

  const country = SCHOLARSHIP_COUNTRIES.find(({ code }) => code === program.countryCode)

  const name = `${program.programName}, ${program.universityName}`
  const path = appPaths.programs.detail.getHref(program.id)

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Trang chủ', path: appPaths.home.href },
            { name: 'Chương trình', path: appPaths.programs.href },
            { name, path },
          ]),
          ...(program.guide
            ? [
                howToJsonLd({
                  name: `Cách nộp hồ sơ ${name}`,
                  description: program.guide.timeline ?? `Các bước nộp hồ sơ ${name}.`,
                  path,
                  steps: program.guide.steps,
                  supplies: program.guide.documents.map((document) => document.name),
                }),
              ]
            : []),
        ]}
      />
      <ProgramDetailPage id={id} initialData={program} />
      <RelatedLinks
        title="Xem thêm"
        links={[
          ...program.scholarships.map((scholarship) => ({
            href: appPaths.scholarships.detail.getHref(scholarship.slug),
            label: scholarship.title,
          })),
          ...(country
            ? [
                {
                  href: appPaths.scholarships.country.getHref(country.slug),
                  label: `Học bổng ${country.name}`,
                },
              ]
            : []),
        ]}
      />
    </>
  )
}
