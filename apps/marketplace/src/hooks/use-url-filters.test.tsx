import { act, renderHook } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { useRouter } from 'next/navigation'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { oneOf, useUrlFilters } from '@/hooks/use-url-filters'

import type { ReadonlyURLSearchParams } from 'next/navigation'
import type { Mock } from 'vitest'

function setup() {
  const { result } = renderHook(() => ({ filters: useUrlFilters(), router: useRouter() }))
  return {
    result,
    replaced: () => (result.current.router.replace as Mock).mock.calls.map(([href]) => href),
  }
}

afterEach(() => {
  vi.useRealTimers()
  window.history.replaceState(null, '', '/')
})

describe('useUrlFilters', () => {
  it('goes back to the first page and keeps the other filters when one changes', () => {
    window.history.replaceState(null, '', '/?q=btc&page=3')
    const { result, replaced } = setup()

    act(() => result.current.filters.update({ status: 'active' }))

    expect(replaced()).toEqual(['/?q=btc&status=active'])
  })

  it('drops a cleared filter and the first page from the URL', () => {
    window.history.replaceState(null, '', '/?status=active&page=2')
    const { result, replaced } = setup()

    act(() => result.current.filters.update({ status: undefined }))
    act(() => result.current.filters.setPage(1))

    expect(replaced()).toEqual(['/', '/?status=active'])
  })

  it('writes the typed search once typing pauses', () => {
    vi.useFakeTimers()
    const { result, replaced } = setup()

    act(() => result.current.filters.setSearch(' wha'))
    act(() => result.current.filters.setSearch(' whale '))
    expect(replaced()).toEqual([])

    act(() => vi.advanceTimersByTime(300))
    expect(replaced()).toEqual(['/?q=whale'])
  })
})

describe('useUrlFilters search box', () => {
  it('follows the URL when the search is cleared by navigation', () => {
    const params = vi.spyOn(navigation, 'useSearchParams')
    params.mockReturnValue(new URLSearchParams('q=btc') as ReadonlyURLSearchParams)
    const { result, rerender } = renderHook(() => useUrlFilters())
    expect(result.current.search).toBe('btc')

    params.mockReturnValue(new URLSearchParams() as ReadonlyURLSearchParams)
    rerender()

    expect(result.current.search).toBe('')
    params.mockRestore()
  })
})

describe('oneOf', () => {
  it('ignores a value that is not an option', () => {
    expect(oneOf(['active', 'draft'], 'hidden')).toBeUndefined()
    expect(oneOf(['active', 'draft'], 'draft')).toBe('draft')
  })
})
