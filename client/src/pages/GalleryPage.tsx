import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { ApiError } from '../api/client'
import { toAdminDataError, toPhotoDeleteError } from '../api/errors'
import { photosApi } from '../api/photos'
import type { ServerPhoto } from '../api/types'
import { BrandLoader } from '../components/BrandLoader'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Icon } from '../components/Icon'
import { Reveal, Stagger, StaggerLi } from '../components/Motion'
import { SplitReveal } from '../components/SplitReveal'
import { GridLines } from '../components/Technical'
import { fetchOwnPhotos } from '../lib/adminQueries'
import { downloadPhotoFile } from '../lib/download'
import { formatDate, remainingLabel } from '../lib/format'
import { useReducedMotion } from '../lib/hooks'
import { queryKeys } from '../lib/queryClient'
import { useAppStore } from '../store/useAppStore'

export function GalleryPage() {
  const showToast = useAppStore((state) => state.showToast)
  const reducedMotion = useReducedMotion()
  const queryClient = useQueryClient()
  const photosQuery = useQuery({
    queryKey: queryKeys.photos.own,
    queryFn: fetchOwnPhotos,
  })
  const photos = photosQuery.data?.photos ?? []
  const totalPhotos = photosQuery.data?.total ?? photos.length
  const deleteMutation = useMutation({
    mutationFn: (id: number) => photosApi.delete(id),
  })
  const [pendingDelete, setPendingDelete] = useState<ServerPhoto | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<number | null>(null)
  const [activePhotoId, setActivePhotoId] = useState<number | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const lastFocusedRef = useRef<HTMLElement | null>(null)

  const activePhoto =
    activePhotoId === null
      ? null
      : photos.find((photo) => photo.id === activePhotoId) ?? null
  const modalOpen = activePhoto !== null

  const invalidateGalleries = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.photos.own }),
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.photos }),
    ])

  const openPhoto = (photo: ServerPhoto) => {
    lastFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    setActivePhotoId(photo.id)
  }

  const openDeleteDialog = (photo: ServerPhoto) => {
    setDeleteError(null)
    setPendingDelete(photo)
  }

  const closeDeleteDialog = () => {
    if (deleteMutation.isPending) return
    setPendingDelete(null)
    setDeleteError(null)
  }

  const handleDownload = async (photo: ServerPhoto) => {
    if (downloadingId !== null) return
    setDownloadingId(photo.id)
    try {
      await downloadPhotoFile(photo.downloadUrl, photo.fileName)
      showToast('Download started.')
    } catch (error) {
      showToast(
        error instanceof Error && error.message
          ? error.message
          : 'Could not download the photo. Please try again.',
      )
    } finally {
      setDownloadingId((current) => (current === photo.id ? null : current))
    }
  }

  const confirmDelete = async () => {
    if (!pendingDelete || deleteMutation.isPending) return
    const target = pendingDelete
    setDeleteError(null)
    try {
      await deleteMutation.mutateAsync(target.id)
      setPendingDelete(null)
      setActivePhotoId((current) => (current === target.id ? null : current))
      showToast('Photo permanently deleted from your gallery.')
      void invalidateGalleries()
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        setPendingDelete(null)
        setActivePhotoId((current) => (current === target.id ? null : current))
        showToast('That photo is no longer in your gallery. Refreshing your photos.')
        void invalidateGalleries()
        return
      }
      const message = toPhotoDeleteError(error)
      setDeleteError(message)
      showToast(message)
    }
  }

  useEffect(() => {
    if (!modalOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 0)
    const trigger = lastFocusedRef.current
    return () => {
      window.clearTimeout(focusTimer)
      document.body.style.overflow = previousOverflow
      if (trigger?.isConnected) trigger.focus()
    }
  }, [modalOpen])

  useEffect(() => {
    if (!modalOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (pendingDelete) return
        event.preventDefault()
        setActivePhotoId(null)
        return
      }
      if (event.key === 'Tab' && !pendingDelete) {
        const dialog = dialogRef.current
        if (!dialog) return
        const focusable = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          ),
        )
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [modalOpen, pendingDelete])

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
          <ul className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {photos.map((photo) => (
              <StaggerLi key={photo.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => openPhoto(photo)}
                  aria-label={`Open ${photo.templateName} photo`}
                  className="group block w-full cursor-zoom-in border-2 border-ink bg-surface-raised p-1.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
                >
                  <motion.div
                    layoutId={reducedMotion ? undefined : `gallery-photo-${photo.id}`}
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 300, damping: 34 }
                    }
                    className="flex aspect-[4/5] w-full items-center justify-center overflow-hidden border border-border-subtle bg-surface-raised"
                  >
                    <img
                      src={photo.imageUrl}
                      alt=""
                      draggable={false}
                      className="block h-full w-full object-contain"
                    />
                  </motion.div>
                </button>
              </StaggerLi>
            ))}
          </ul>
        </Stagger>
      )}

      <AnimatePresence>
        {activePhoto && (
          <motion.div
            key="gallery-photo-modal"
            role="presentation"
            data-lenis-prevent
            className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-ink/70 p-4 sm:p-6"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.18, ease: 'easeOut' }}
            onClick={(event) => {
              if (event.target === event.currentTarget && !pendingDelete) {
                setActivePhotoId(null)
              }
            }}
          >
            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="gallery-photo-title"
              aria-describedby="gallery-photo-meta"
              data-lenis-prevent
              className="my-auto flex w-full max-w-3xl flex-col items-center"
            >
              <div
                className="flex w-full flex-col gap-3"
                style={{ width: 'min(100%, 56dvh)', maxWidth: '36rem' }}
              >
                <div
                  className="relative border-2 border-ink bg-surface p-1.5"
                  style={{ aspectRatio: '4 / 5' }}
                >
                  <motion.div
                    layoutId={
                      reducedMotion ? undefined : `gallery-photo-${activePhoto.id}`
                    }
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 300, damping: 34 }
                    }
                    className="flex h-full w-full items-center justify-center overflow-hidden border border-border-subtle bg-surface-raised"
                  >
                    <img
                      src={activePhoto.imageUrl}
                      alt={`${activePhoto.templateName} photo`}
                      draggable={false}
                      className="block h-full w-full object-contain"
                    />
                  </motion.div>
                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={() => setActivePhotoId(null)}
                    disabled={Boolean(pendingDelete)}
                    aria-label="Close photo preview"
                    className="absolute right-2 top-2 z-10 inline-flex size-11 items-center justify-center border-2 border-ink bg-surface text-ink hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] disabled:opacity-50"
                  >
                    <Icon name="close" className="size-5" />
                  </button>
                  <div className="absolute inset-x-0 bottom-0 z-10 grid grid-cols-2 gap-2 border-t-2 border-ink bg-surface p-2">
                    <button
                      type="button"
                      className="btn btn-danger min-h-11 px-2 text-xs"
                      onClick={() => openDeleteDialog(activePhoto)}
                      disabled={Boolean(pendingDelete)}
                    >
                      <Icon name="delete" className="size-4" />
                      Delete
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary min-h-11 px-2 text-xs"
                      onClick={() => void handleDownload(activePhoto)}
                      disabled={downloadingId !== null || Boolean(pendingDelete)}
                      aria-busy={downloadingId === activePhoto.id}
                    >
                      <Icon name="download" className="size-4" />
                      {downloadingId === activePhoto.id ? 'Preparing…' : 'Download'}
                    </button>
                  </div>
                </div>
                <div className="w-full border-2 border-ink bg-surface p-4 text-ink sm:p-5">
                  <h2
                    id="gallery-photo-title"
                    className="min-w-0 break-words text-lg font-semibold leading-snug sm:text-xl"
                  >
                    {activePhoto.templateName}
                  </h2>
                  <dl
                    id="gallery-photo-meta"
                    className="mt-3 grid grid-cols-2 gap-3 border-t border-border-subtle pt-3 text-xs"
                  >
                    <div>
                      <dt className="text-ink-muted">Saved</dt>
                      <dd className="mono-data mt-0.5 text-ink">
                        {formatDate(activePhoto.createdAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Storage</dt>
                      <dd className="mono-data mt-0.5 text-ink">
                        {remainingLabel(activePhoto.expiresAt)}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this photo from your gallery?"
        confirmLabel="Delete permanently"
        loadingLabel="Deleting…"
        cancelLabel="Cancel"
        busy={deleteMutation.isPending}
        onConfirm={() => void confirmDelete()}
        onCancel={closeDeleteDialog}
      >
        <p>This can’t be undone. The photo will be permanently removed.</p>
        {deleteError && (
          <p role="alert" className="mt-3 font-medium text-danger">
            {deleteError}
          </p>
        )}
      </ConfirmDialog>
    </div>
  )
}
