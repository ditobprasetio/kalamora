import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { Icon } from '../../components/Icon'
import { Reveal } from '../../components/Motion'
import { PhotoGallery } from '../../components/PhotoGallery'
import { SplitReveal } from '../../components/SplitReveal'
import { GridLines } from '../../components/Technical'
import { ownPhotosQueryOptions } from '../../lib/ownPhotosQuery'

export function AdminPhotosPage() {
  const photosQuery = useQuery(ownPhotosQueryOptions)
  const totalCount = photosQuery.data?.total ?? photosQuery.data?.photos.length ?? 0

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
              Photos you saved while trying templates. Saved for 30 days; download
              or delete them here.
            </p>
          </div>
          <div className="border-l-2 border-ink pl-4">
            <p className="mono-label text-ink-muted">Photos</p>
            <p className="font-mono text-5xl font-semibold leading-none sm:text-6xl">
              {photosQuery.data ? totalCount.toString().padStart(2, '0') : '--'}
            </p>
          </div>
        </Reveal>
      </section>

      <PhotoGallery
        photosQuery={photosQuery}
        gridClassName="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
        layoutIdPrefix="admin-photo"
        emptyState={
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
        }
      />
    </div>
  )
}
