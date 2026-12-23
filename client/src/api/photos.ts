import { apiFetch } from './client'
import type {
  PaginationMeta,
  PaginationParams,
  PhotoCreateInput,
  ServerPhoto,
} from './types'

export const photosApi = {
  list(params?: PaginationParams) {
    return apiFetch<ServerPhoto[], PaginationMeta>('/api/photos', {
      method: 'GET',
      query: { page: params?.page, limit: params?.limit },
    })
  },

  create(input: PhotoCreateInput) {
    const form = new FormData()
    if (input.image instanceof File) {
      form.append('image', input.image, input.image.name)
    } else {
      form.append('image', input.image, input.imageFileName ?? 'photo.jpg')
    }
    form.append('templateId', String(input.templateId))
    form.append('clientRequestId', input.clientRequestId)
    return apiFetch<{ photo: ServerPhoto }>('/api/photos', {
      method: 'POST',
      body: form,
      timeoutMs: 60000,
    }).then((response) => response.data.photo)
  },

  delete(id: number) {
    return apiFetch<void>(`/api/photos/${id}`, {
      method: 'DELETE',
    }).then(() => undefined)
  },
}
