import Link from 'next/link'

interface PageLinksProps {
  page: number
  hasMore: boolean
  /** Builds the URL of a page, keeping the current filters */
  getHref: (page: number) => string
}

/** Previous/next links that work without JavaScript and that crawlers can follow. */
export function PageLinks({ page, hasMore, getHref }: PageLinksProps) {
  if (page === 1 && !hasMore) return null
  const link = 'rounded-lg border border-stone-300 bg-white px-3 py-1.5 hover:border-slate-400'

  return (
    <nav aria-label="Phân trang" className="flex items-center gap-3 text-sm text-slate-700">
      {page > 1 && (
        <Link href={getHref(page - 1)} className={link} rel="prev">
          ← Trang trước
        </Link>
      )}
      <span>Trang {page}</span>
      {hasMore && (
        <Link href={getHref(page + 1)} className={link} rel="next">
          Trang sau →
        </Link>
      )}
    </nav>
  )
}
