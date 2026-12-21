/** One page of a larger result, with the size of the whole result */
export interface Page<T> {
  items: T[]
  total: number
}

export interface PageRequest {
  page: number
  pageSize: number
}

export const DEFAULT_PAGE_SIZE = 20

export const toPageRequest = (query: { page?: number; pageSize?: number }): PageRequest => ({
  page: query.page ?? 1,
  pageSize: query.pageSize ?? DEFAULT_PAGE_SIZE,
})

/** Offset-paginated list envelope */
export function toOffsetList<T, V>(page: Page<T>, request: PageRequest, toView: (item: T) => V) {
  return {
    object: 'list' as const,
    data: page.items.map((item) => toView(item)),
    page: request.page,
    pageSize: request.pageSize,
    total: page.total,
    hasMore: request.page * request.pageSize < page.total,
  }
}
