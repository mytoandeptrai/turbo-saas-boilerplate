import { notFound } from 'next/navigation'

import { RelatedLinks } from '@/components/seo/related-links'
import { appPaths } from '@/config/app-paths'
import { ToneBadge } from '@/features/labor-export/components/labor-badges'
import { LaborDisclaimer } from '@/features/labor-export/components/labor-nav'
import { AGENCY_CHECKS, formatAges, formatDay, SOURCE_TYPES } from '@/features/labor-export/format'
import { DetailLayout, Fact } from '@/features/scholarships/components/detail-layout'
import { countryName, formatDate } from '@/features/scholarships/format'
import { breadcrumbJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { getLaborJobOrder } from '@/lib/seo/portal-data'
import { pageMetadata } from '@/lib/seo/site'

import type { Metadata } from 'next'

type Props = PageProps<'/xuat-khau-lao-dong/don-hang/[id]'>

const UUID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const order = UUID.test(id) ? await getLaborJobOrder(id) : null
  if (!order) return {}

  return pageMetadata({
    title: `${order.title} (${countryName(order.country)})`,
    description:
      order.summary || `Đơn hàng ${order.title} tại ${countryName(order.country)}, kèm nguồn gốc.`,
    path: appPaths.laborExport.jobOrders.getHref(order.id),
    // A closed order should leave search results
    noIndex: order.expired,
  })
}

export default async function Page({ params }: Props) {
  const { id } = await params
  const order = UUID.test(id) ? await getLaborJobOrder(id) : null
  if (!order) notFound()

  const source = SOURCE_TYPES[order.sourceType]
  const check = AGENCY_CHECKS[order.agencyCheck.check]
  const { agency } = order.agencyCheck

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Trang chủ', path: appPaths.home.href },
          { name: 'Xuất khẩu lao động', path: appPaths.laborExport.href },
          { name: 'Đơn hàng', path: appPaths.laborExport.jobOrders.href },
          { name: order.title, path: appPaths.laborExport.jobOrders.getHref(order.id) },
        ])}
      />
      <DetailLayout
        backHref={appPaths.laborExport.jobOrders.href}
        backLabel="Đơn hàng"
        title={order.title}
        subtitle={[countryName(order.country), order.location].filter(Boolean).join(' · ')}
        badges={
          <>
            {order.expired && <ToneBadge tone="critical">Đã hết hạn</ToneBadge>}
            <ToneBadge tone={source.tone}>{source.label}</ToneBadge>
          </>
        }
      >
        <dl className="grid gap-4 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
          <Fact label="Thu nhập">{order.salary ?? 'Không nêu'}</Fact>
          <Fact label="Độ tuổi">{formatAges(order.minAge, order.maxAge)}</Fact>
          <Fact label="Giới tính">{order.gender ?? 'Không nêu'}</Fact>
          <Fact label="Số lượng tuyển">{order.openings ?? 'Không nêu'}</Fact>
          <Fact label="Ngành nghề">{order.industry ?? 'Không nêu'}</Fact>
          <Fact label="Thời hạn hợp đồng">{order.contractDuration ?? 'Không nêu'}</Fact>
          <Fact label="Hạn nộp hồ sơ">{formatDay(order.deadline)}</Fact>
          <Fact label="Ngày thi tuyển">{formatDay(order.interviewDate)}</Fact>
          <Fact label="Nơi tiếp nhận">{order.employer ?? 'Không nêu'}</Fact>
          <Fact label="Đơn vị phái cử">{order.agencyName ?? 'Không nêu'}</Fact>
          <Fact label="Nguồn">{order.sourceName}</Fact>
          <Fact label="Thấy trên trang gốc lần cuối">{formatDate(order.lastCrawledAt)}</Fact>
        </dl>

        {order.summary && (
          <p className="rounded-xl border border-stone-200 bg-white p-5 text-sm text-slate-700">
            {order.summary}
          </p>
        )}

        <section className="space-y-2 rounded-xl border border-stone-200 bg-white p-5 text-sm text-slate-700">
          <h2 className="font-semibold text-slate-900">Đối chiếu đơn vị phái cử</h2>
          <ToneBadge tone={check.tone}>{check.label}</ToneBadge>
          <p>{check.detail}</p>
          {agency && (
            <p>
              Mục khớp: {agency.name} (số {agency.registryNumber}).
            </p>
          )}
          {order.sourceType === 'THIRD_PARTY' && (
            <p>
              Đơn hàng này do {order.sourceName} đăng; chúng tôi không kiểm chứng nội dung và không
              có cơ quan nào xác nhận nó. Danh sách OTIT chỉ áp dụng cho thực tập sinh kỹ năng đi
              Nhật Bản và không thay cho giấy phép của Bộ Nội vụ.
            </p>
          )}
        </section>

        <LaborDisclaimer />
        <a
          href={order.sourceUrl}
          target="_blank"
          rel="noreferrer nofollow"
          className="text-sm text-slate-700 underline underline-offset-4 hover:text-slate-900"
        >
          Xem đơn hàng trên trang gốc ({order.sourceName})
        </a>
      </DetailLayout>
      <RelatedLinks
        title="Xem thêm"
        links={[
          { href: appPaths.laborExport.jobOrders.href, label: 'Tất cả đơn hàng' },
          { href: appPaths.laborExport.agencies.href, label: 'Tra cứu công ty phái cử' },
          { href: appPaths.laborExport.href, label: 'Chương trình của nhà nước' },
        ]}
      />
    </>
  )
}
