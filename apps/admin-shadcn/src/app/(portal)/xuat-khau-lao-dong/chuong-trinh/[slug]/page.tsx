import { notFound } from 'next/navigation'

import { RelatedLinks } from '@/components/seo/related-links'
import { appPaths } from '@/config/app-paths'
import { ToneBadge } from '@/features/labor-export/components/labor-badges'
import { LaborDisclaimer } from '@/features/labor-export/components/labor-nav'
import { formatAges, PROGRAM_TYPE_LABELS, SOURCE_TYPES } from '@/features/labor-export/format'
import { DetailLayout, Fact } from '@/features/scholarships/components/detail-layout'
import { countryName, formatDate } from '@/features/scholarships/format'
import { breadcrumbJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { getLaborProgram } from '@/lib/seo/portal-data'
import { pageMetadata } from '@/lib/seo/site'

import type { Metadata } from 'next'

type Props = PageProps<'/xuat-khau-lao-dong/chuong-trinh/[slug]'>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const program = await getLaborProgram(slug)
  if (!program) return {}

  return pageMetadata({
    title: `${program.name}: điều kiện, chi phí và cách tham gia`,
    description:
      program.summaryMd ||
      `Điều kiện và cách tham gia ${program.name} tại ${countryName(program.country)}.`,
    path: appPaths.laborExport.programs.getHref(program.slug),
  })
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  const program = await getLaborProgram(slug)
  if (!program) notFound()

  const source = SOURCE_TYPES[program.sourceType]

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Trang chủ', path: appPaths.home.href },
          { name: 'Xuất khẩu lao động', path: appPaths.laborExport.href },
          { name: program.name, path: appPaths.laborExport.programs.getHref(program.slug) },
        ])}
      />
      <DetailLayout
        backHref={appPaths.laborExport.href}
        backLabel="Xuất khẩu lao động"
        title={program.name}
        subtitle={countryName(program.country)}
        badges={
          <>
            <ToneBadge tone="neutral">{PROGRAM_TYPE_LABELS[program.programType]}</ToneBadge>
            <ToneBadge tone={source.tone}>{source.label}</ToneBadge>
          </>
        }
      >
        <dl className="grid gap-4 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
          <Fact label="Độ tuổi">{formatAges(program.minAge, program.maxAge)}</Fact>
          <Fact label="Học vấn tối thiểu">{program.educationMin ?? 'Không nêu'}</Fact>
          <Fact label="Ngoại ngữ">{program.languageRequirement ?? 'Không nêu'}</Fact>
          <Fact label="Thu nhập">{program.salary ?? 'Không nêu'}</Fact>
          <Fact label="Chi phí">{program.cost ?? 'Không nêu'}</Fact>
          <Fact label="Thời hạn hợp đồng">{program.contractDuration ?? 'Không nêu'}</Fact>
          <Fact label="Đơn vị thực hiện">{program.operator ?? 'Không nêu'}</Fact>
          <Fact label="Ngành nghề">
            {program.industries.length > 0 ? program.industries.join(', ') : 'Không nêu'}
          </Fact>
          <Fact label="Cập nhật lần cuối">{formatDate(program.lastCrawledAt)}</Fact>
        </dl>

        {(program.summaryMd || program.steps.length > 0) && (
          <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 text-sm text-slate-700">
            {program.summaryMd && <p>{program.summaryMd}</p>}
            {program.steps.length > 0 && (
              <>
                <h2 className="pt-2 font-semibold text-slate-900">Cách tham gia</h2>
                <ol className="list-decimal space-y-1 pl-5">
                  {program.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </>
            )}
          </section>
        )}

        <p className="text-sm text-slate-600">
          Mục “Không nêu” nghĩa là trang nguồn không ghi thông tin đó, không phải là không có yêu
          cầu.
        </p>
        <LaborDisclaimer />
        <a
          href={program.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-slate-700 underline underline-offset-4 hover:text-slate-900"
        >
          {program.sourceType === 'OFFICIAL'
            ? 'Xem trang chính thức'
            : 'Xem trang nguồn (bên thứ ba)'}
        </a>
      </DetailLayout>
      <RelatedLinks
        title="Xem thêm"
        links={[
          { href: appPaths.laborExport.jobOrders.href, label: 'Đơn hàng đang tuyển' },
          { href: appPaths.laborExport.agencies.href, label: 'Tra cứu công ty phái cử' },
          { href: appPaths.laborExport.href, label: 'Tất cả chương trình' },
        ]}
      />
    </>
  )
}
