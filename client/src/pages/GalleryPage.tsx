import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { Icon } from '../components/Icon'
import { Reveal } from '../components/Motion'
import { PhotoGallery } from '../components/PhotoGallery'
import { ownPhotosQueryOptions } from '../lib/ownPhotosQuery'
import { SplitReveal } from '../components/SplitReveal'
import { GridLines } from '../components/Technical'

export function GalleryPage() {
  const photosQuery = useQuery(ownPhotosQueryOptions)
  const photos = photosQuery.data?.photos ?? []
  const totalPhotos = photosQuery.data?.total ?? photos.length

  return (
    <div className="flex flex-col gap-8">
      <section className="relative isolate overflow-hidden border-b-2 border-ink pb-6">
        <GridLines className="text-border-subtle" />
        <Reveal className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0 max-w-2xl">
            <SplitReveal
              as="h1"
              text="Gallery"
              className="display-section text-ink"
              trigger="mount"
            />
            <p className="mt-4 max-w-xl text-ink-muted">
              {photosQuery.isPending
                ? 'Loading your private gallery.'
                : photos.length > 0
                  ? 'Saved for 30 days in your private gallery.'
                  : 'No photos in your gallery yet. Your first session will appear here, saved for 30 days.'}
            </p>
          </div>
          <div className="border-l-2 border-ink pl-4">
            <p className="mono-label text-ink-muted">Photos</p>
            <p className="font-mono text-5xl font-semibold leading-none sm:text-6xl">
              {photosQuery.data ? totalPhotos.toString().padStart(2, '0') : '--'}
            </p>
          </div>
        </Reveal>
      </section>

      <PhotoGallery
        photosQuery={photosQuery}
        emptyState={
          <section className="relative isolate overflow-hidden border-2 border-ink bg-surface-raised">
            <GridLines className="text-border-subtle" />
            <div className="relative grid gap-6 p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-7">
                <SplitReveal
                  as="h2"
                  text="Your gallery is empty."
                  className="display-section text-ink"
                />
                <p className="mt-4 max-w-md text-ink-muted">
                  Start your first session, pick favourite photos, then save the result
                  here.
                </p>
                <Link to="/templates" className="btn btn-primary mt-6 w-full sm:w-auto">
                  <Icon name="camera" className="size-5" />
                  Pick a template
                </Link>
              </div>
              <div className="lg:col-span-5">
                <div
                  className="mx-auto grid w-full max-w-xs grid-cols-2 gap-2"
                  aria-hidden="true"
                >
                  {[1, 2, 3, 4].map((item) => (
                    <div
                      key={item}
                      className="flex aspect-[4/5] items-end border-2 border-dashed border-ink bg-surface p-2"
                    >
                      <span className="mono-data text-xs text-ink-muted">
                        {String(item).padStart(2, '0')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        }
      />
    </div>
  )
}
