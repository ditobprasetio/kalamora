import type { ApiEnvelope } from '../api/client'
import type { PaginationMeta } from '../api/types'

const PAGE_LIMIT = 100

interface PaginationResult<T> {
  items: T[]
  total: number
  truncated: boolean
}

export async function fetchAllPages<T>(
  loadPage: (
    page: number,
    limit: number,
  ) => Promise<ApiEnvelope<T[], PaginationMeta>>,
  maxPages = 20,
): Promise<PaginationResult<T>> {
  const items: T[] = []
  let total = 0
  let page = 1
  let completed = false

  while (page <= maxPages) {
    const response = await loadPage(page, PAGE_LIMIT)
    const pageItems = response.data ?? []
    items.push(...pageItems)
    total = response.meta?.total ?? items.length
    const totalPages =
      response.meta?.totalPages ??
      (pageItems.length < PAGE_LIMIT ? page : page + 1)
    if (pageItems.length === 0 || page >= totalPages) {
      completed = true
      break
    }
    page += 1
  }

  return {
    items,
    total,
    truncated: !completed || items.length < total,
  }
}
