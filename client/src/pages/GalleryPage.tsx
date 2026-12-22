import { useState } from 'react'
import { Link } from 'react-router'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Icon } from '../components/Icon'
import { Reveal, Stagger, StaggerLi } from '../components/Motion'
import { SplitReveal } from '../components/SplitReveal'
import { TemplateArt } from '../components/TemplateArt'
import { GridLines } from '../components/Technical'
import type { GalleryPhoto } from '../data/types'
import { downloadPhotoSvg } from '../lib/art'
import { formatDate, remainingLabel } from '../lib/format'
import { wait } from '../lib/wait'
import { useAppStore } from '../store/useAppStore'

export function GalleryPage() {
  const user = useAppStore((state) => state.user)
  const photos = useAppStore((state) => state.photos)
  const deletePhoto = useAppStore((state) => state.deletePhoto)
  const showToast = useAppStore((state) => state.showToast)
  const [pendingDelete, setPendingDelete] = useState<GalleryPhoto | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const myPhotos = user
    ? photos.filter((photo) => photo.owner === user.username)
    : []

  const handleDownload = async (photo: GalleryPhoto) => {
    if (downloadingId) return
    setDownloadingId(photo.id)
    await wait(350)
    try {
      downloadPhotoSvg(photo)
      showToast('Photo downloaded as an SVG file.')
    } catch {
      showToast('Download is not available in this browser.')
    } finally {
      setDownloadingId(null)
    }
  }

  const confirmDelete = async () => {
    if (!pendingDelete || deleting) return
    setDeleting(true)
    await wait(450)
    deletePhoto(pendingDelete.id)
    setPendingDelete(null)
    setDeleting(false)
    showToast('Photo permanently deleted from your gallery.')
  }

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
              {myPhotos.length > 0
                ? 'Saved for 30 days in your private gallery.'
                : 'No photos in your gallery yet. Your first session will appear here, saved for 30 days.'}
            </p>
          </div>
          <div className="border-l-2 border-ink pl-4">
            <p className="mono-label text-ink-muted">Photos</p>
            <p className="font-mono text-5xl font-semibold leading-none sm:text-6xl">
              {myPhotos.length.toString().padStart(2, '0')}
            </p>
          </div>
        </Reveal>
      </section>

      {myPhotos.length === 0 ? (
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
      ) : (
        <Stagger>
          <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {myPhotos.map((photo, index) => (
            <StaggerLi
              key={photo.id}
              className="flex min-w-0 flex-col border-t-2 border-ink pt-3"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-2xl font-semibold leading-none text-accent-strong">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="mono-label text-ink-muted">Saved session</span>
              </div>
              <div className="mt-3 border-2 border-ink bg-surface-raised p-1.5">
                <TemplateArt
                  image={photo.image}
                  width={photo.width}
                  height={photo.height}
                  slots={photo.slots}
                  shots={photo.shots}
                  framed={false}
                  className="border border-border-subtle"
                />
              </div>
              <div className="flex flex-1 flex-col pt-4">
                <h2 className="text-xl font-semibold leading-snug">
                  {photo.templateName}
                </h2>
                <dl className="mt-3 grid grid-cols-2 gap-3 border-y border-border-subtle py-2 text-xs">
                  <div>
                    <dt className="text-ink-muted">Saved</dt>
                    <dd className="mono-data mt-0.5 text-ink">
                      {formatDate(photo.createdAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Storage</dt>
                    <dd className="mono-data mt-0.5 text-ink">
                      {remainingLabel(photo.expiresAt)}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary px-2 text-xs"
                    onClick={() => handleDownload(photo)}
                    disabled={downloadingId !== null}
                    aria-busy={downloadingId === photo.id}
                  >
                    <Icon name="download" className="size-4" />
                    {downloadingId === photo.id ? 'Preparing…' : 'Download photo'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger px-2 text-xs"
                    onClick={() => setPendingDelete(photo)}
                  >
                    <Icon name="delete" className="size-4" />
                    Delete photo
                  </button>
                </div>
              </div>
            </StaggerLi>
          ))}
          </ul>
        </Stagger>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this photo from your gallery?"
        confirmLabel="Delete permanently"
        loadingLabel="Deleting…"
        cancelLabel="Cancel"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      >
        <p>This can’t be undone. The photo will be permanently removed.</p>
      </ConfirmDialog>
    </div>
  )
}
