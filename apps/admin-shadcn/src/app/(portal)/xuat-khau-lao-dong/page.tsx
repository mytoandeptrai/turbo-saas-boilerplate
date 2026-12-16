import Link from 'next/link'

import { appPaths } from '@/config/app-paths'
import { JobOrderCard } from '@/features/labor-export/components/job-order-card'
import { LaborDisclaimer, LaborNav } from '@/features/labor-export/components/labor-nav'
import { ProgramCard } from '@/features/labor-export/components/program-card'
import { HubSwitcher } from '@/features/study-abroad-hub/hub-switcher'
import { breadcrumbJsonLd, itemListJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { getLaborJobOrders, getLaborPrograms } from '@/lib/seo/portal-data'
import { pageMetadata } from '@/lib/seo/site'

import type { Metadata } from 'next'

const LATEST_ORDERS = 6

export const metadata: Metadata = pageMetadata({
  title: 'Xuất khẩu lao động: chương trình, đơn hàng và tra cứu công ty',
  description:
    'Thông tin đi làm việc ở Nhật Bản, Hàn Quốc, Đài Loan, Đức: chương trình của nhà nước (EPS, IM Japan, điều dưỡng Đức), đơn hàng đang tuyển kèm nguồn gốc và tra cứu tổ chức phái cử.',
  path: appPaths.laborExport.href,
})

export default async function Page() {
  const [programs, orders] = await Promise.all([
    getLaborPrograms(),
    getLaborJobOrders({ pageSize: LATEST_ORDERS }),
  ])
  const government = programs?.data.filter((program) => program.programType === 'GOVERNMENT') ?? []
  const viaCompanies = programs?.data.filter((program) => program.programType === 'PRIVATE') ?? []

  return (
    <div className="flex flex-col gap-6 p-4 pt-0 text-slate-900">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Trang chủ', path: appPaths.home.href },
            { name: 'Xuất khẩu lao động', path: appPaths.laborExport.href },
          ]),
          itemListJsonLd(
            'Chương trình đi làm việc ở nước ngoài',
            (programs?.data ?? []).map((program) => ({
              name: program.name,
              path: appPaths.laborExport.programs.getHref(program.slug),
            })),
          ),
        ]}
      />
      <HubSwitcher active="labor-export" />
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Xuất khẩu lao động</h1>
        <p className="text-sm text-slate-600">
          Điều kiện, chi phí và cách tham gia các chương trình đi làm việc ở nước ngoài, lấy từ
          trang của cơ quan nhà nước; đơn hàng đang tuyển kèm liên kết về trang gốc.
        </p>
      </div>
      <LaborNav active="programs" />
      <LaborDisclaimer />

      {!programs && <p className="text-sm text-rose-700">Không tải được danh sách chương trình.</p>}

      {government.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Chương trình của nhà nước</h2>
          <p className="text-sm text-slate-600">
            Do Trung tâm Lao động ngoài nước (Bộ Nội vụ) tuyển chọn trực tiếp, không qua công ty.
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            {government.map((program) => (
              <ProgramCard key={program.id} program={program} />
            ))}
          </div>
        </section>
      )}

      {viaCompanies.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Đi qua doanh nghiệp dịch vụ</h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {viaCompanies.map((program) => (
              <ProgramCard key={program.id} program={program} />
            ))}
          </div>
        </section>
      )}

      {orders && orders.data.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-lg font-semibold">Đơn hàng mới cập nhật</h2>
            <Link
              href={appPaths.laborExport.jobOrders.href}
              className="text-sm text-slate-700 underline underline-offset-4 hover:text-slate-900"
            >
              Xem tất cả {orders.total} đơn hàng
            </Link>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {orders.data.map((order) => (
              <JobOrderCard key={order.id} order={order} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
