import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { toAdminDataError } from '../../api/errors'
import type { ServerAdminPhoto } from '../../api/types'
import { AdminPhotoCard } from '../../components/AdminPhotoCard'
import { BrandLoader } from '../../components/BrandLoader'
import { Icon } from '../../components/Icon'
import { Reveal, Stagger, StaggerLi } from '../../components/Motion'
import { SplitReveal } from '../../components/SplitReveal'
import { GridLines } from '../../components/Technical'
import { fetchOwnPhotos } from '../../lib/adminQueries'
import { queryKeys } from '../../lib/queryClient'
import { useAppStore } from '../../store/useAppStore'

export function AdminPhotosPage() {
  const user = useAppStore((state) => state.user)
  const photosQuery = useQuery({
    queryKey: queryKeys.photos.own,
    queryFn: fetchOwnPhotos,
  })
  const photos: ServerAdminPhoto[] = (photosQuery.data?.photos ?? []).map(
    (photo) => ({
      ...photo,
      owner: {
        id: user?.id ?? 0,
        username: user?.username ?? 'admin',
        email: user?.email ?? '',
      },
    }),
  )
  const totalCount = photosQuery.data?.total ?? photos.length

  return (
    <div className="flex flex-col gap-6">
      <section className="relative isolate overflow-hidden border-b-2 border-ink pb-5">
        <GridLines className="text-border-subtle" />
        <Reveal className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0 max-w-2xl">
            <SplitReveal
              as="h1"
              text="My gallery"
              className="display-section text-ink"
              trigger="mount"
            />
            <p className="mt-3 max-w-xl text-sm leading-6 text-ink-muted sm:text-base">
              Photos you saved while trying templates. Saved for 30 days; no delete
              actions here.
            </p>
          </div>
          <div className="border-l-2 border-ink pl-4">
            <p className="mono-label text-ink-muted">Photos</p>
            <p className="font-mono text-5xl font-semibold leading-none sm:text-6xl">
              {photosQuery.data
                ? totalCount.toString().padStart(2, '0')
                : '--'}
            </p>
          </div>
        </Reveal>
      </section>

      {photosQuery.isPending ? (
        <section
          aria-label="Loading photos"
          className="relative isolate flex min-h-56 items-center justify-center overflow-hidden border-2 border-ink bg-surface-raised p-6"
        >
          <GridLines className="text-border-subtle" />
          <BrandLoader label="Loading photos" />
        </section>
      ) : photosQuery.isError ? (
        <section
          role="alert"
          className="relative isolate overflow-hidden border-2 border-ink bg-surface-raised p-6 sm:p-8"
        >
          <GridLines className="text-border-subtle" />
          <div className="relative flex flex-col items-start gap-4">
            <h2 className="text-2xl font-semibold leading-tight">
              Could not load your photos.
            </h2>
            <p className="max-w-md text-sm leading-6 text-ink-muted">
              {toAdminDataError(photosQuery.error, 'ownPhotos')}
            </p>
            <button
              type="button"
              onClick={() => void photosQuery.refetch()}
              disabled={photosQuery.isFetching}
              aria-busy={photosQuery.isFetching}
              className="btn btn-primary min-h-11 w-full min-w-0 sm:w-auto"
            >
              {photosQuery.isFetching ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        </section>
      ) : photos.length === 0 ? (
        <section className="relative isolate overflow-hidden border-2 border-ink bg-surface-raised">
          <GridLines className="text-border-subtle" />
          <Reveal className="relative flex flex-col items-start gap-5 p-6 sm:p-10">
            <img
              src="/brand/graphics/slot-frame.svg"
              alt=""
              className="h-16 w-16"
              width={64}
              height={64}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="text-2xl font-semibold sm:text-3xl">
                No saved photos yet.
              </h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-ink-muted">
                Try a template in the photobooth, save your favourite frames, and
                the snapshot will show up here.
              </p>
            </div>
            <Link to="/admin/templates" className="btn btn-primary">
              <Icon name="camera" className="size-5" />
              Try a template
            </Link>
          </Reveal>
        </section>
      ) : (
        <Stagger>
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {photos.map((photo, index) => (
              <StaggerLi key={photo.id} className="min-w-0">
                <AdminPhotoCard photo={photo} index={index} />
              </StaggerLi>
            ))}
          </ul>
        </Stagger>
      )}
    </div>
  )
}
