import type { ShootSub, Stage } from './types'

interface PhaseStatusInput {
  stage: Stage
  sub: ShootSub
  shotIndex: number
  totalShots: number
  count: number
  templateName: string
  slotCount: number
  selectedCount: number
  activePhotoId: string | null
  adjustSlotId: string | null
  uploadErrorMessage?: string
}

export function phaseStatusText({
  stage,
  sub,
  shotIndex,
  totalShots,
  count,
  templateName,
  slotCount,
  selectedCount,
  activePhotoId,
  adjustSlotId,
  uploadErrorMessage,
}: PhaseStatusInput): string {
  return stage === 'summary'
    ? `Preparing a session with ${templateName}. ${totalShots} shots.`
    : stage === 'shoot'
      ? sub === 'count'
        ? `Shot ${shotIndex + 1} of ${totalShots}. Countdown ${count}.`
        : sub === 'flash'
          ? `Shot ${shotIndex + 1} captured.`
          : '2-second pause.'
      : stage === 'select'
        ? `All shots done. Pick ${slotCount} photos. Selected ${selectedCount} of ${slotCount}.`
        : stage === 'place'
          ? activePhotoId
            ? 'Tap a slot to place the photo.'
            : adjustSlotId
              ? 'Adjusting photo. Drag or zoom in the slot, then press Done.'
              : `Fill ${slotCount} slots.`
          : stage === 'eject'
            ? 'Saving your photo.'
            : stage === 'error'
              ? uploadErrorMessage ?? 'Could not save the photo.'
              : 'Session result preview.'
}
