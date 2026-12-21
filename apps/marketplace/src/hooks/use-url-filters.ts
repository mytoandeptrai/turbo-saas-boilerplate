'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

/** The option matching a query value, so a hand-edited URL cannot select an unknown filter */
export function oneOf<T extends string>(
  options: readonly T[],
  value: string | null,
): T | undefined {
  return options.find((option) => option === value)
}

/**
 * Keeps a list's search, filters and page in the URL, so the view can be shared
 * and survives a reload. Changing a filter goes back to the first page.
 */
export function useUrlFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const q = params.get('q') ?? ''
  const page = Math.max(1, Math.floor(Number(params.get('page'))) || 1)
  const [search, setSearch] = useState(q)
  const written = useRef(q)

  const update = useCallback(
    (changes: Record<string, string | undefined>) => {
      // Read the live URL: a debounced search may run after another filter changed it
      const next = new URLSearchParams(window.location.search)
      next.delete('page')
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      const query = next.toString()
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
    },
    [router, pathname],
  )

  const setPage = useCallback(
    (value: number) => update({ page: value > 1 ? String(value) : undefined }),
    [update],
  )

  useEffect(() => {
    const typed = search.trim()
    if (typed === q) return
    const timer = setTimeout(() => {
      written.current = typed
      update({ q: typed || undefined })
    }, 300)
    return () => clearTimeout(timer)
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- debounce only reacts to typing
  }, [search])

  // A link or the back button can change the search without typing: show what is applied
  useEffect(() => {
    if (q === written.current) return
    written.current = q
    setSearch(q)
  }, [q])

  return { params, q, page, search, setSearch, setPage, update }
}
