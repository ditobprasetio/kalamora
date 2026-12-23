import type { QueryClient } from '@tanstack/react-query'
import { adminTemplatesApi, templatesApi } from '../api/templates'
import { mapServerTemplate } from '../api/mappers'
import type { Template } from '../data/types'
import { fetchAllPages } from './pagination'
import { queryKeys } from './queryClient'

export async function fetchActiveTemplates(): Promise<Template[]> {
  const { items } = await fetchAllPages((page, limit) =>
    templatesApi.listActive({ page, limit }),
  )
  return items
    .map(mapServerTemplate)
    .filter((template) => template.isActive)
}

export async function fetchAdminTemplates(): Promise<Template[]> {
  const { items } = await fetchAllPages((page, limit) =>
    adminTemplatesApi.list({ page, limit }),
  )
  return items.map(mapServerTemplate)
}

export async function invalidateTemplateQueries(
  client: QueryClient,
  options?: { photos?: boolean },
): Promise<void> {
  const invalidations = [
    client.invalidateQueries({ queryKey: queryKeys.admin.templates }),
    client.invalidateQueries({ queryKey: queryKeys.templates.active }),
  ]
  if (options?.photos) {
    invalidations.push(
      client.invalidateQueries({ queryKey: queryKeys.admin.photos }),
    )
  }
  await Promise.all(invalidations)
}
