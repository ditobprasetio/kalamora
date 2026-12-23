import { apiFetch } from './client'
import { toServerSlots } from './mappers'
import type {
  PaginationMeta,
  PaginationParams,
  ServerTemplate,
  TemplateCreateInput,
  TemplateUpdateInput,
} from './types'

function appendImage(form: FormData, image: File | Blob, fileName?: string): void {
  if (image instanceof File) {
    form.append('image', image, image.name)
    return
  }
  form.append('image', image, fileName ?? 'image.jpg')
}

export const templatesApi = {
  listActive(params?: PaginationParams) {
    return apiFetch<ServerTemplate[], PaginationMeta>('/api/templates', {
      method: 'GET',
      query: { page: params?.page, limit: params?.limit },
    })
  },
}

export const adminTemplatesApi = {
  list(params?: PaginationParams) {
    return apiFetch<ServerTemplate[], PaginationMeta>('/api/admin/templates', {
      method: 'GET',
      query: { page: params?.page, limit: params?.limit },
    })
  },

  create(input: TemplateCreateInput) {
    const form = new FormData()
    appendImage(form, input.image, input.imageFileName)
    form.append('name', input.name)
    form.append('slots', JSON.stringify(toServerSlots(input.slots)))
    return apiFetch<{ template: ServerTemplate }>('/api/admin/templates', {
      method: 'POST',
      body: form,
      timeoutMs: 60000,
    }).then((response) => response.data.template)
  },

  update(id: number, patch: TemplateUpdateInput) {
    const body: Record<string, unknown> = {}
    if (patch.name !== undefined) body.name = patch.name
    if (patch.slots !== undefined) body.slots = toServerSlots(patch.slots)
    if (patch.isActive !== undefined) body.isActive = patch.isActive
    return apiFetch<{ template: ServerTemplate }>(`/api/admin/templates/${id}`, {
      method: 'PATCH',
      body,
    }).then((response) => response.data.template)
  },

  replaceImage(id: number, image: File | Blob, imageFileName?: string) {
    const form = new FormData()
    appendImage(form, image, imageFileName)
    return apiFetch<{ template: ServerTemplate }>(`/api/admin/templates/${id}/image`, {
      method: 'PUT',
      body: form,
      timeoutMs: 60000,
    }).then((response) => response.data.template)
  },

  delete(id: number) {
    return apiFetch<void>(`/api/admin/templates/${id}`, {
      method: 'DELETE',
    }).then(() => undefined)
  },
}
