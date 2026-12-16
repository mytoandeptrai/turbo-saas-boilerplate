import { appPaths } from '@/config/app-paths'
import { ToneBadge } from '@/features/labor-export/components/labor-badges'
import { LaborDisclaimer, LaborNav } from '@/features/labor-export/components/labor-nav'
import { PageLinks } from '@/features/labor-export/components/page-links'
import { AGENCY_STATUSES, formatDay } from '@/features/labor-export/format'
import { formatDate } from '@/features/scholarships/format'
import { HubSwitcher } from '@/features/study-abroad-hub/hub-switcher'
import { breadcrumbJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { getLaborAgencies } from '@/lib/seo/portal-data'
import { pageMetadata } from '@/lib/seo/site'

import type { Metadata } from 'next'

type Props = PageProps<'/xuat-khau-lao-dong/tra-cuu-cong-ty'>

const OTIT_LIST_URL = 'https://www.otit.go.jp/system/sender/list_sender/'
const FIELD = 'h-9 rounded-lg border border-stone-300 bg-white px-3 text-sm text-slate-900'

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

export const metadata: Metadata = pageMetadata({
  title: 'Tra cứu công ty phái cử thực tập sinh sang Nhật Bản',
  description:
    'Tra tên công ty xuất khẩu lao động trong danh sách tổ chức phái cử Việt Nam được Nhật Bản (OTIT) công nhận, gồm cả các tổ chức đã bị xoá khỏi danh sách.',
  path: appPaths.laborExport.agencies.href,
})

export default async function Page({ searchParams }: Props) {
  const params = await searchParams
  const search = first(params.q)?.trim() ?? ''
  const requested = first(params.status)
  const status = requested === 'LISTED' || requested === 'REMOVED' ? requested : undefined
  const page = Math.max(1, Number.parseInt(first(params.page) ?? '1', 10) || 1)

  const agencies = await getLaborAgencies({
    page,
    ...(search && { search }),
    ...(status && { status }),
  })

  const getHref = (target: number) => {
    const query = new URLSearchParams({
      ...(search && { q: search }),
      ...(status && { status }),
      ...(target > 1 && { page: String(target) }),
    }).toString()
    return `${appPaths.laborExport.agencies.href}${query ? `?${query}` : ''}`
  }

  return (
    <div className="flex flex-col gap-4 p-4 pt-0 text-slate-900">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Trang chủ', path: appPaths.home.href },
          { name: 'Xuất khẩu lao động', path: appPaths.laborExport.href },
          { name: 'Tra cứu công ty', path: appPaths.laborExport.agencies.href },
        ])}
      />
      <HubSwitcher active="labor-export" />
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Tra cứu công ty phái cử</h1>
        <p className="text-sm text-slate-600">
          Danh sách tổ chức phái cử Việt Nam được Tổ chức Thực tập kỹ năng người nước ngoài của Nhật
          Bản (OTIT) công nhận, và các tổ chức đã bị xoá khỏi danh sách.
        </p>
      </div>
      <LaborNav active="agencies" />

      <aside className="rounded-xl border border-stone-200 bg-white p-4 text-sm text-slate-700">
        <p className="font-semibold text-slate-900">Phạm vi của danh sách này</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>Chỉ áp dụng cho chương trình thực tập sinh kỹ năng đi Nhật Bản.</li>
          <li>
            Đây không phải danh sách giấy phép của Cục Quản lý lao động ngoài nước (Bộ Nội vụ). Công
            ty đưa lao động đi Đài Loan, Hàn Quốc hay nước khác sẽ không có ở đây dù có giấy phép.
          </li>
          <li>
            Tên được ghi bằng tiếng Anh như trong tệp của OTIT; hãy thử tên viết tắt nếu không tìm
            thấy.
          </li>
        </ul>
        <p className="mt-2">
          <a
            href={OTIT_LIST_URL}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4 hover:text-slate-900"
          >
            Xem danh sách gốc trên trang OTIT
          </a>
          {agencies?.lastVerifiedAt &&
            ` · Sao chép lần cuối: ${formatDate(agencies.lastVerifiedAt)}`}
        </p>
      </aside>

      <form action={appPaths.laborExport.agencies.href} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-slate-600">
          Tên công ty, số OTIT hoặc địa chỉ
          <input
            type="search"
            name="q"
            defaultValue={search}
            maxLength={100}
            placeholder="Ví dụ: GLODECO hoặc VNM000005"
            className={`${FIELD} w-72`}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-slate-600">
          Tình trạng
          <select name="status" defaultValue={status ?? ''} className={FIELD}>
            <option value="">Tất cả</option>
            <option value="LISTED">{AGENCY_STATUSES.LISTED.label}</option>
            <option value="REMOVED">{AGENCY_STATUSES.REMOVED.label}</option>
          </select>
        </label>
        <button
          type="submit"
          className="h-9 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-700"
        >
          Tra cứu
        </button>
      </form>

      {agencies ? (
        <>
          <p className="text-sm text-slate-500">{agencies.total} tổ chức</p>
          <ul className="space-y-3">
            {agencies.data.map((agency) => (
              <li
                key={agency.id}
                className="space-y-1 rounded-xl border border-stone-200 bg-white p-4 text-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-slate-900">{agency.name}</h2>
                  <ToneBadge tone={AGENCY_STATUSES[agency.status].tone}>
                    {AGENCY_STATUSES[agency.status].label}
                  </ToneBadge>
                </div>
                <p className="text-slate-600">
                  Số OTIT: {agency.registryNumber} · Công nhận: {formatDay(agency.approvedOn)}
                  {agency.removedOn && ` · Xoá: ${formatDay(agency.removedOn)}`}
                </p>
                {agency.address && <p className="text-slate-600">{agency.address}</p>}
                {agency.website && (
                  <a
                    href={agency.website}
                    target="_blank"
                    rel="noreferrer nofollow"
                    className="break-all text-slate-700 underline underline-offset-4"
                  >
                    {agency.website}
                  </a>
                )}
              </li>
            ))}
          </ul>
          {agencies.data.length === 0 && (
            <p className="rounded-lg border border-dashed border-stone-300 p-8 text-center text-sm text-slate-600">
              Không tìm thấy tổ chức nào khớp. Điều này chưa có nghĩa công ty không có giấy phép:
              hãy kiểm tra thêm tại Cục Quản lý lao động ngoài nước.
            </p>
          )}
          <PageLinks page={page} hasMore={agencies.hasMore} getHref={getHref} />
        </>
      ) : (
        <p className="text-sm text-rose-700">Không tải được danh sách.</p>
      )}
      <LaborDisclaimer />
    </div>
  )
}
