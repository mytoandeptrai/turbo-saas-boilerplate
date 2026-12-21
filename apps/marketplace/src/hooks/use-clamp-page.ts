import { useEffect } from 'react'

/** Steps back to the last page when the list shrinks below the current one */
export function useClampPage(
  page: number,
  totalPages: number,
  setPage: (page: number) => void,
  loaded: boolean,
) {
  const lastPage = Math.max(totalPages, 1)
  useEffect(() => {
    if (loaded && page > lastPage) setPage(lastPage)
  }, [loaded, page, lastPage, setPage])
}
