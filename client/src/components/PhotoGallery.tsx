import { useRef, useState, type ReactNode } from 'react'
import {
  useMutation,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query'
import { motion } from 'motion/react'
import { ApiError } from '../api/client'
import { toAdminDataError, toPhotoDeleteError } from '../api/errors'
import { photosApi } from '../api/photos'
import type { ServerPhoto } from '../api/types'
import type { OwnPhotosResult } from '../lib/adminQueries'
import { downloadPhotoFile } from '../lib/download'
import { formatDate, remainingLabel } from '../lib/format'
import { useReducedMotion } from '../lib/hooks'
import { queryKeys } from '../lib/queryClient'
import { useAppStore } from '../store/useAppStore'
import { BrandLoader } from './BrandLoader'
import { ConfirmDialog } from './ConfirmDialog'
import { DetailModal } from './DetailModal'
import { Icon } from './Icon'
import { Stagger, StaggerLi } from './Motion'
import { GridLines } from './Technical'

interface PhotoGalleryProps {
  photosQuery: UseQueryResult<OwnPhotosResult>
  emptyState: ReactNode
  gridClassName?: string
  layoutIdPrefix?: string
}

export function PhotoGallery({
  photosQuery,
  emptyState,
  gridClassName = 'grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3',
  layoutIdPrefix = 'gallery-photo',
}: PhotoGalleryProps) {
  const showToast = useAppStore((state) => state.showToast)
  const reducedMotion = useReducedMotion()
  const queryClient = useQueryClient()
  const photos = photosQuery.data?.photos ?? []
  const deleteMutation = useMutation({
    mutationFn: (id: number) => photosApi.delete(id),
  })
  const [selectedPhoto, setSelectedPhoto] = useState<ServerPhoto | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<ServerPhoto | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<number | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  const invalidateGalleries = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.photos.own }),
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.photos }),
    ])

  const openPhoto = (photo: ServerPhoto) => {
    setSelectedPhoto(photo)
    setModalOpen(true)
  }

  const closePhoto = () => {
    if (pendingDelete) return
    setModalOpen(false)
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
      setModalOpen(false)
      showToast('Photo permanently deleted from your gallery.')
      void invalidateGalleries()
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        setPendingDelete(null)
        setModalOpen(false)
        showToast('That photo is no longer in your gallery. Refreshing your photos.')
        void invalidateGalleries()
        return
      }
      const message = toPhotoDeleteError(error)
      setDeleteError(message)
      showToast(message)
    }
  }

  if (photosQuery.isPending) {
    return (
      <section
        aria-label="Loading photos"
        className="relative isolate flex min-h-56 items-center justify-center overflow-hidden border-2 border-ink bg-surface-raised p-6"
      >
        <GridLines className="text-border-subtle" />
        <BrandLoader label="Loading photos" />
      </section>
    )
  }

  if (photosQuery.isError) {
    return (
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
    )
  }

  if (photos.length === 0) {
    return <>{emptyState}</>
  }

  return (
    <>
      <Stagger>
        <ul className={gridClassName}>
          {photos.map((photo) => (
            <StaggerLi key={photo.id} className="min-w-0">
              <button
                type="button"
                onClick={() => openPhoto(photo)}
                aria-label={`Open ${photo.templateName} photo`}
                className="group block w-full cursor-zoom-in border-2 border-ink bg-surface-raised p-1.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
              >
                <motion.div
                  layoutId={
                    reducedMotion ? undefined : `${layoutIdPrefix}-${photo.id}`
                  }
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

      {selectedPhoto && (
        <DetailModal
          open={modalOpen}
          onClose={closePhoto}
          locked={Boolean(pendingDelete)}
          initialFocusRef={closeButtonRef}
          labelledBy="photo-detail-title"
          describedBy="photo-detail-meta"
        >
          <div className="flex shrink-0 items-center justify-center bg-surface-raised p-3 sm:p-4 lg:min-h-0 lg:flex-1">
            <motion.div
              layoutId={
                reducedMotion
                  ? undefined
                  : `${layoutIdPrefix}-${selectedPhoto.id}`
              }
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 300, damping: 34 }
              }
              className="flex max-h-[55dvh] w-full items-center justify-center overflow-hidden border border-border-subtle bg-surface-raised lg:max-h-[calc(100dvh-5rem)]"
            >
              <img
                src={selectedPhoto.imageUrl}
                alt={`${selectedPhoto.templateName} photo`}
                draggable={false}
                className="block max-h-[55dvh] w-auto max-w-full object-contain lg:max-h-[calc(100dvh-5rem)]"
              />
            </motion.div>
          </div>

          <div className="flex w-full shrink-0 flex-col border-t-2 border-ink bg-surface lg:min-h-0 lg:w-80 lg:shrink lg:overflow-hidden lg:border-l-2 lg:border-t-0 xl:w-96">
            <div className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-ink px-4 py-2.5">
              <p className="mono-label text-ink-muted">Photo details</p>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closePhoto}
                disabled={Boolean(pendingDelete)}
                aria-label="Close photo preview"
                className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:text-ink disabled:opacity-50"
              >
                <Icon name="close" className="size-5" />
              </button>
            </div>

            <div
              className="p-4 sm:p-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
              data-lenis-prevent
            >
              <h2
                id="photo-detail-title"
                className="min-w-0 break-words text-lg font-semibold leading-snug sm:text-xl"
              >
                {selectedPhoto.templateName}
              </h2>
              <dl
                id="photo-detail-meta"
                className="mt-3 grid grid-cols-2 gap-3 border-t border-border-subtle pt-3 text-xs"
              >
                <div>
                  <dt className="text-ink-muted">Saved</dt>
                  <dd className="mono-data mt-0.5 text-ink">
                    {formatDate(selectedPhoto.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Storage</dt>
                  <dd className="mono-data mt-0.5 text-ink">
                    {remainingLabel(selectedPhoto.expiresAt)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="shrink-0 border-t-2 border-ink bg-surface p-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="btn btn-danger min-h-11 w-full px-3 text-xs"
                  onClick={() => openDeleteDialog(selectedPhoto)}
                  disabled={Boolean(pendingDelete)}
                >
                  <Icon name="delete" className="size-4" />
                  Delete
                </button>
                <button
                  type="button"
                  className="btn btn-secondary min-h-11 w-full px-3 text-xs"
                  onClick={() => void handleDownload(selectedPhoto)}
                  disabled={downloadingId !== null || Boolean(pendingDelete)}
                  aria-busy={downloadingId === selectedPhoto.id}
                >
                  <Icon name="download" className="size-4" />
                  {downloadingId === selectedPhoto.id ? 'Preparing…' : 'Download'}
                </button>
              </div>
            </div>
          </div>
        </DetailModal>
      )}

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
    </>
  )
}
