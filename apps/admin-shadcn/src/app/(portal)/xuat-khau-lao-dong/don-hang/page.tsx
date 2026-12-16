import { appPaths } from '@/config/app-paths'
import { JobOrderCard } from '@/features/labor-export/components/job-order-card'
import { LaborDisclaimer, LaborNav } from '@/features/labor-export/components/labor-nav'
import { PageLinks } from '@/features/labor-export/components/page-links'
import { LABOR_COUNTRY_CODES } from '@/features/labor-export/format'
import { countryName } from '@/features/scholarships/format'
import { HubSwitcher } from '@/features/study-abroad-hub/hub-switcher'
import { breadcrumbJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { getLaborJobOrders } from '@/lib/seo/portal-data'
import { pageMetadata } from '@/lib/seo/site'

import type { Metadata } from 'next'

type Props = PageProps<'/xuat-khau-lao-dong/don-hang'>

const PAGE_SIZE = 20
const FIELD = 'h-9 rounded-lg border border-stone-300 bg-white px-3 text-sm text-slate-900'

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

export const metadata: Metadata = pageMetadata({
  title: 'Đơn hàng xuất khẩu lao động đang tuyển',
  description:
    'Đơn hàng đi làm việc ở Nhật Bản, Đài Loan, Hàn Quốc, Đức đang tuyển: thu nhập, độ tuổi, hạn nộp hồ sơ, kèm liên kết về trang gốc và ghi rõ nguồn nhà nước hay bên thứ ba.',
  path: appPaths.laborExport.jobOrders.href,
})

export default async function Page({ searchParams }: Props) {
  const params = await searchParams
  const search = first(params.q)?.trim() ?? ''
  const requested = first(params.country)?.toUpperCase()
  const country = LABOR_COUNTRY_CODES.find((code) => code === requested)
  const page = Math.max(1, Number.parseInt(first(params.page) ?? '1', 10) || 1)

  const orders = await getLaborJobOrders({
    page,
    pageSize: PAGE_SIZE,
    ...(country && { countries: [country] }),
    ...(search && { search }),
  })

  const getHref = (target: number) => {
    const query = new URLSearchParams({
      ...(search && { q: search }),
      ...(country && { country }),
      ...(target > 1 && { page: String(target) }),
    }).toString()
    return `${appPaths.laborExport.jobOrders.href}${query ? `?${query}` : ''}`
  }

  return (
    <div className="flex flex-col gap-4 p-4 pt-0 text-slate-900">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Trang chủ', path: appPaths.home.href },
          { name: 'Xuất khẩu lao động', path: appPaths.laborExport.href },
          { name: 'Đơn hàng', path: appPaths.laborExport.jobOrders.href },
        ])}
      />
      <HubSwitcher active="labor-export" />
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Đơn hàng đang tuyển</h1>
        <p className="text-sm text-slate-600">
          Tóm tắt từ thông báo tuyển của Trung tâm Lao động ngoài nước và từ trang của một số công
          ty. Đơn quá hạn tự ẩn. Bấm vào từng đơn để xem trang gốc.
        </p>
      </div>
      <LaborNav active="jobOrders" />

      <form action={appPaths.laborExport.jobOrders.href} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-slate-600">
          Từ khoá
          <input
            type="search"
            name="q"
            defaultValue={search}
            maxLength={100}
            placeholder="Ngành, địa điểm, công ty"
            className={`${FIELD} w-64`}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-slate-600">
          Nước
          <select name="country" defaultValue={country ?? ''} className={FIELD}>
            <option value="">Tất cả</option>
            {LABOR_COUNTRY_CODES.map((code) => (
              <option key={code} value={code}>
                {countryName(code)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="h-9 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-700"
        >
          Lọc
        </button>
      </form>

      {orders ? (
        <>
          <p className="text-sm text-slate-500">{orders.total} đơn hàng còn hạn</p>
          <div className="grid gap-4 lg:grid-cols-2">
            {orders.data.map((order) => (
              <JobOrderCard key={order.id} order={order} />
            ))}
          </div>
          {orders.data.length === 0 && (
            <p className="rounded-lg border border-dashed border-stone-300 p-8 text-center text-sm text-slate-600">
              Không có đơn hàng nào khớp bộ lọc.
            </p>
          )}
          <PageLinks page={page} hasMore={orders.hasMore} getHref={getHref} />
        </>
      ) : (
        <p className="text-sm text-rose-700">Không tải được danh sách đơn hàng.</p>
      )}
      <LaborDisclaimer />
    </div>
  )
}
