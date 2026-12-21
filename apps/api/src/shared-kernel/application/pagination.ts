/** One page of a larger result, with the size of the whole result */
export interface Page<T> {
  items: T[]
  total: number
}

export interface PageRequest {
  page: number
  /** Unset returns the whole result */
  pageSize?: number
}

export const DEFAULT_PAGE_SIZE = 20

export const toPageRequest = (query: {
  page?: number
  pageSize?: number
}): Required<PageRequest> => ({
  page: query.page ?? 1,
  pageSize: query.pageSize ?? DEFAULT_PAGE_SIZE,
})

/** Pages only when the caller asks for it, so lists that predate pagination stay complete */
export const toOptionalPageRequest = (query: { page?: number; pageSize?: number }): PageRequest =>
  query.page === undefined && query.pageSize === undefined ? { page: 1 } : toPageRequest(query)

export const toSkipTake = (request: PageRequest) =>
  request.pageSize === undefined
    ? {}
    : { skip: (request.page - 1) * request.pageSize, take: request.pageSize }

/** Offset-paginated list envelope */
export function toOffsetList<T, V>(page: Page<T>, request: PageRequest, toView: (item: T) => V) {
  const pageSize = request.pageSize ?? page.total
  return {
    object: 'list' as const,
    data: page.items.map((item) => toView(item)),
    page: request.page,
    pageSize,
    total: page.total,
    hasMore: request.page * pageSize < page.total,
  }
}
