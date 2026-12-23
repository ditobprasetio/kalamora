import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toPhotoUploadError, type PhotoUploadErrorInfo } from '../api/errors'
import { photosApi } from '../api/photos'
import type { ServerPhoto } from '../api/types'
import type { PhotoShot, Slot, SlotTransform, Template } from '../data/types'
import { playSave, unlockAudio } from '../lib/audio'
import { composePhoto } from '../lib/compose'
import { downloadPhotoFile } from '../lib/download'
import { useReducedMotion } from '../lib/hooks'
import { createClientRequestId } from '../lib/id'
import { queryKeys } from '../lib/queryClient'
import { shotsForSlots } from '../lib/slots'
import {
  fetchActiveTemplates,
  fetchAdminTemplates,
} from '../lib/templateQueries'
import {
  clampTransform,
  DEFAULT_TRANSFORM,
  PHOTO_ASPECT,
} from '../lib/transform'
import { RESULT_EJECT_MS, wait } from '../lib/wait'
import { useAppStore } from '../store/useAppStore'
import { CaptureStage } from './photobooth/CaptureStage'
import { EjectStage } from './photobooth/EjectStage'
import { InactiveBarrier } from './photobooth/InactiveBarrier'
import { PlaceStage } from './photobooth/PlaceStage'
import { ResultStage } from './photobooth/ResultStage'
import { SelectStage } from './photobooth/SelectStage'
import { SessionHeader } from './photobooth/SessionHeader'
import { SessionSummary } from './photobooth/SessionSummary'
import { TemplateLoadError, TemplateLoading, TemplateNotFound } from './photobooth/TemplateStates'
import type { ShootSub, SlotPlacement, Stage } from './photobooth/types'
import { UploadErrorStage } from './photobooth/UploadErrorStage'
import { phaseStatusText } from './photobooth/phaseStatus'
import { buildPreview } from './photobooth/preview'
import { useCameraStream, stopStreamTracks } from './photobooth/useCameraStream'
import { useCaptureSequence } from './photobooth/useCaptureSequence'

export function PhotoboothPage() {
  const { templateId } = useParams()
  const user = useAppStore((state) => state.user)
  const isAdmin = user?.role === 'admin'
  const templatesQuery = useQuery({
    queryKey: isAdmin ? queryKeys.admin.templates : queryKeys.templates.active,
    queryFn: isAdmin ? fetchAdminTemplates : fetchActiveTemplates,
    enabled: Boolean(user),
  })
  const template = templatesQuery.data?.find(
    (item) => String(item.id) === templateId,
  )
  const backTo = isAdmin ? '/admin/templates' : '/templates'

  if (templatesQuery.isPending) return <TemplateLoading backTo={backTo} />

  if (templatesQuery.isError) {
    return (
      <TemplateLoadError
        backTo={backTo}
        error={templatesQuery.error}
        retrying={templatesQuery.isFetching}
        onRetry={() => void templatesQuery.refetch()}
      />
    )
  }

  if (!template) return <TemplateNotFound backTo={backTo} />

  if (!template.isActive) {
    return (
      <InactiveBarrier
        template={template}
        isAdmin={isAdmin}
        backTo={backTo}
      />
    )
  }

  return <PhotoboothSession key={template.id} template={template} backTo={backTo} />
}

function PhotoboothSession({
  template,
  backTo,
}: {
  template: Template
  backTo: string
}) {
  const queryClient = useQueryClient()
  const showToast = useAppStore((state) => state.showToast)
  const reducedMotion = useReducedMotion()

  const slotCount = template.slots.length
  const totalShots = shotsForSlots(slotCount)

  const [stage, setStage] = useState<Stage>('summary')
  const [sub, setSub] = useState<ShootSub>('count')
  const [count, setCount] = useState(5)
  const [shotIndex, setShotIndex] = useState(0)
  const [shots, setShots] = useState<PhotoShot[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [placements, setPlacements] = useState<Record<string, SlotPlacement>>({})
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null)
  const [adjustSlotId, setAdjustSlotId] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<PhotoUploadErrorInfo | null>(null)
  const [resultPhoto, setResultPhoto] = useState<ServerPhoto | null>(null)
  const [downloadingResult, setDownloadingResult] = useState(false)
  const aliveRef = useRef(true)
  const shotUrlsRef = useRef<string[]>([])
  const finalBlobRef = useRef<Blob | null>(null)
  const clientRequestIdRef = useRef<string | null>(null)
  const runIdRef = useRef(0)
  const {
    facing,
    muted,
    mutedRef,
    videoRef,
    streamRef,
    requestSeqRef,
    cameraStarting,
    cameraError,
    setCameraError,
    setCameraStarting,
    stopCamera,
    openCamera,
    retryShootCamera,
    toggleFacing,
    toggleMute,
  } = useCameraStream({ stage, aliveRef })

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      runIdRef.current += 1
      requestSeqRef.current += 1
      stopStreamTracks(streamRef.current)
      streamRef.current = null
      for (const url of shotUrlsRef.current) URL.revokeObjectURL(url)
      shotUrlsRef.current = []
    }
  }, [requestSeqRef, streamRef])

  useCaptureSequence({
    stage,
    sub,
    count,
    shotIndex,
    totalShots,
    cameraError,
    cameraStarting,
    videoRef,
    streamRef,
    aliveRef,
    shotUrlsRef,
    mutedRef,
    setCount,
    setSub,
    setShotIndex,
    setShots,
    setStage,
    setCameraError,
  })

  const selectedShots = selectedIds
    .map((id) => shots.find((shot) => shot.id === id))
    .filter((shot): shot is PhotoShot => Boolean(shot))

  const { previewShots, previewTransforms } = buildPreview(
    template,
    placements,
    shots,
  )

  const revokeShotUrls = () => {
    for (const url of shotUrlsRef.current) URL.revokeObjectURL(url)
    shotUrlsRef.current = []
  }

  const resetSession = () => {
    runIdRef.current += 1
    finalBlobRef.current = null
    clientRequestIdRef.current = null
    revokeShotUrls()
    stopCamera()
    setStage('summary')
    setSub('count')
    setCount(5)
    setShotIndex(0)
    setShots([])
    setSelectedIds([])
    setPlacements({})
    setActivePhotoId(null)
    setAdjustSlotId(null)
    setUploadError(null)
    setResultPhoto(null)
    setDownloadingResult(false)
    setCameraError(null)
    setCameraStarting(false)
  }

  const startSession = async () => {
    if (cameraStarting) return
    unlockAudio()
    resetSession()
    const started = await openCamera(facing)
    if (started) setStage('shoot')
  }

  const toggleSelected = (shotId: string) => {
    setSelectedIds((previous) => {
      if (previous.includes(shotId)) {
        return previous.filter((id) => id !== shotId)
      }
      if (previous.length >= slotCount) return previous
      return [...previous, shotId]
    })
  }

  const handleSlotTap = (slot: Slot) => {
    if (activePhotoId) {
      setPlacements((previous) => {
        const next: Record<string, SlotPlacement> = {}
        for (const [slotId, placement] of Object.entries(previous)) {
          if (placement.shotId !== activePhotoId) next[slotId] = placement
        }
        next[slot.id] = { shotId: activePhotoId, ...DEFAULT_TRANSFORM }
        return next
      })
      setActivePhotoId(null)
      setAdjustSlotId(null)
      return
    }
    if (placements[slot.id]) {
      setAdjustSlotId(slot.id)
      return
    }
    setAdjustSlotId(null)
  }

  const handleAdjustTransform = (slot: Slot, next: SlotTransform) => {
    const placement = placements[slot.id]
    const shot = placement
      ? shots.find((item) => item.id === placement.shotId) ?? null
      : null
    const photoAspect =
      shot && shot.width > 0 && shot.height > 0
        ? shot.width / shot.height
        : PHOTO_ASPECT
    const clamped = clampTransform(
      next,
      slot,
      template.width,
      template.height,
      photoAspect,
    )
    setPlacements((previous) => {
      const current = previous[slot.id]
      if (!current) return previous
      return { ...previous, [slot.id]: { ...current, ...clamped } }
    })
  }

  const handleResetSlot = (slot: Slot) => {
    setPlacements((previous) => {
      const current = previous[slot.id]
      if (!current) return previous
      return { ...previous, [slot.id]: { ...current, ...DEFAULT_TRANSFORM } }
    })
  }

  const handleRemoveSlot = (slot: Slot) => {
    setPlacements((previous) => {
      const next = { ...previous }
      delete next[slot.id]
      return next
    })
    setAdjustSlotId((previous) => (previous === slot.id ? null : previous))
  }

  const finalizePhoto = () => {
    setAdjustSlotId(null)
    setUploadError(null)
    setResultPhoto(null)
    setStage('eject')
    const runId = ++runIdRef.current
    const ejectDelay = reducedMotion
      ? Promise.resolve()
      : wait(RESULT_EJECT_MS)
    const work = (async () => {
      let blob = finalBlobRef.current
      if (!blob) {
        blob = await composePhoto({
          template,
          shots: previewShots,
          transforms: previewTransforms,
        })
        finalBlobRef.current = blob
      }
      if (!clientRequestIdRef.current) {
        clientRequestIdRef.current = createClientRequestId()
      }
      return photosApi.create({
        image: blob,
        imageFileName: 'photo.jpg',
        templateId: template.id,
        clientRequestId: clientRequestIdRef.current,
      })
    })()
    void Promise.all([ejectDelay, work])
      .then(([, photo]) => {
        if (runId !== runIdRef.current || !aliveRef.current) return
        setResultPhoto(photo)
        playSave(mutedRef.current)
        showToast('Saved to your private gallery for 30 days.')
        setStage('preview')
        void queryClient.invalidateQueries({ queryKey: queryKeys.photos.own })
        void queryClient.invalidateQueries({ queryKey: queryKeys.admin.photos })
      })
      .catch((error: unknown) => {
        if (runId !== runIdRef.current || !aliveRef.current) return
        setUploadError(toPhotoUploadError(error))
        setStage('error')
      })
  }

  const handleRetryUpload = () => {
    if (!uploadError || uploadError.templateUnavailable) return
    finalizePhoto()
  }

  const phaseStatus = phaseStatusText({
    stage,
    sub,
    shotIndex,
    totalShots,
    count,
    templateName: template.name,
    slotCount,
    selectedCount: selectedIds.length,
    activePhotoId,
    adjustSlotId,
    uploadErrorMessage: uploadError?.message,
  })

  const filledCount = template.slots.filter((slot) => placements[slot.id]).length

  const handleResultDownload = async () => {
    if (!resultPhoto || downloadingResult) return
    setDownloadingResult(true)
    try {
      await downloadPhotoFile(
        resultPhoto.downloadUrl,
        resultPhoto.fileName || 'kalamora-photo.jpg',
      )
      showToast('Download started.')
    } catch (error) {
      showToast(
        error instanceof Error && error.message
          ? error.message
          : 'Could not download the photo. Please try again.',
      )
    } finally {
      setDownloadingResult(false)
    }
  }


  return (
    <div className="on-inverse relative flex min-h-dvh flex-col overflow-x-clip bg-ink text-ink-inverse">
      <SessionHeader
        backTo={backTo}
        stage={stage}
        cameraStarting={cameraStarting}
        onFlip={toggleFacing}
        facing={facing}
        muted={muted}
        onToggleMute={toggleMute}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-border-inverse pb-3">
          <p className="mono-label min-w-0 truncate text-ink-inverse-muted">
            {template.name}
          </p>
          <p className="mono-data text-xs text-ink-inverse-muted">
            {slotCount} {slotCount === 1 ? 'slot' : 'slots'} · {totalShots}{' '}
            {totalShots === 1 ? 'shot' : 'shots'}
          </p>
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {phaseStatus}
        </p>
        {stage === 'summary' && (
          <SessionSummary
            template={template}
            slotCount={slotCount}
            totalShots={totalShots}
            cameraError={cameraError}
            cameraStarting={cameraStarting}
            reducedMotion={reducedMotion}
            onStart={startSession}
          />
        )}

        {stage === 'shoot' && (
          <CaptureStage
            reducedMotion={reducedMotion}
            shotIndex={shotIndex}
            totalShots={totalShots}
            facing={facing}
            videoRef={videoRef}
            cameraError={cameraError}
            cameraStarting={cameraStarting}
            retryShootCamera={retryShootCamera}
            shots={shots}
            sub={sub}
            count={count}
          />
        )}

        {stage === 'select' && (
          <SelectStage
            slotCount={slotCount}
            totalShots={totalShots}
            shots={shots}
            selectedIds={selectedIds}
            onToggleSelected={toggleSelected}
            onArrange={() => {
              setPlacements({})
              setActivePhotoId(null)
              setAdjustSlotId(null)
              setStage('place')
            }}
          />
        )}

        {stage === 'place' && (
          <PlaceStage
            template={template}
            shots={shots}
            selectedShots={selectedShots}
            placements={placements}
            transforms={previewTransforms}
            activePhotoId={activePhotoId}
            adjustSlotId={adjustSlotId}
            filledCount={filledCount}
            onSelectPhoto={(shotId) => {
              setAdjustSlotId(null)
              setActivePhotoId((previous) =>
                previous === shotId ? null : shotId,
              )
            }}
            onSlotTap={handleSlotTap}
            onAdjustTransform={handleAdjustTransform}
            onResetSlot={handleResetSlot}
            onRemoveSlot={handleRemoveSlot}
            onDoneAdjust={() => setAdjustSlotId(null)}
            onContinue={finalizePhoto}
          />
        )}

        {stage === 'eject' && (
          <EjectStage
            template={template}
            shots={previewShots}
            transforms={previewTransforms}
            reducedMotion={reducedMotion}
          />
        )}

        {stage === 'preview' && resultPhoto && (
          <ResultStage
            template={template}
            resultPhoto={resultPhoto}
            filledCount={filledCount}
            downloadingResult={downloadingResult}
            onDownload={handleResultDownload}
            onReset={resetSession}
          />
        )}

        {stage === 'error' && uploadError && (
          <UploadErrorStage
            uploadError={uploadError}
            backTo={backTo}
            onRetry={handleRetryUpload}
          />
        )}
      </main>
    </div>
  )
}
