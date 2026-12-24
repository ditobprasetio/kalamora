import { fetchOwnPhotos } from './adminQueries'
import { queryKeys } from './queryClient'

export const ownPhotosQueryOptions = {
  queryKey: queryKeys.photos.own,
  queryFn: fetchOwnPhotos,
}
