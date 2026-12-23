import {
  useEffect,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from 'react'
import { playShutter, playTick } from '../../lib/audio'
import { captureVideoFrame } from '../../lib/camera'
import type { PhotoShot } from '../../data/types'
import type { ShootSub, Stage } from './types'
import { stopStreamTracks } from './useCameraStream'

interface UseCaptureSequenceOptions {
  stage: Stage
  sub: ShootSub
  count: number
  shotIndex: number
  totalShots: number
  cameraError: string | null
  cameraStarting: boolean
  videoRef: RefObject<HTMLVideoElement | null>
  streamRef: RefObject<MediaStream | null>
  aliveRef: RefObject<boolean>
  shotUrlsRef: RefObject<string[]>
  mutedRef: RefObject<boolean>
  setCount: Dispatch<SetStateAction<number>>
  setSub: Dispatch<SetStateAction<ShootSub>>
  setShotIndex: Dispatch<SetStateAction<number>>
  setShots: Dispatch<SetStateAction<PhotoShot[]>>
  setStage: Dispatch<SetStateAction<Stage>>
  setCameraError: Dispatch<SetStateAction<string | null>>
}

export function useCaptureSequence({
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
}: UseCaptureSequenceOptions) {
  useEffect(() => {
    if (stage !== 'shoot') return
    if (cameraError || cameraStarting) return
    if (sub === 'count') {
      playTick(mutedRef.current)
      let cancelled = false
      const timer = window.setTimeout(() => {
        if (count > 1) {
          setCount(count - 1)
          return
        }
        const video = videoRef.current
        if (!video) {
          setCameraError('Camera preview is not ready. Try again.')
          return
        }
        void captureVideoFrame(video)
          .then(({ blob, width, height }) => {
            if (cancelled || !aliveRef.current) return
            const id = `shot-${shotIndex + 1}-${Date.now().toString(36)}`
            const url = URL.createObjectURL(blob)
            shotUrlsRef.current.push(url)
            const shot: PhotoShot = {
              id,
              index: shotIndex + 1,
              blob,
              url,
              width,
              height,
            }
            setShots((previous) => [...previous, shot])
            setSub('flash')
            playShutter(mutedRef.current)
          })
          .catch((error: unknown) => {
            if (cancelled || !aliveRef.current) return
            stopStreamTracks(streamRef.current)
            streamRef.current = null
            const videoElement = videoRef.current
            if (videoElement) videoElement.srcObject = null
            setCameraError(
              error instanceof Error && error.message
                ? error.message
                : 'Could not capture the shot. Try again.',
            )
          })
      }, 1000)
      return () => {
        cancelled = true
        window.clearTimeout(timer)
      }
    }
    if (sub === 'flash') {
      const timer = window.setTimeout(() => {
        if (shotIndex + 1 >= totalShots) {
          setStage('select')
        } else {
          setSub('gap')
        }
      }, 100)
      return () => window.clearTimeout(timer)
    }
    const timer = window.setTimeout(() => {
      setShotIndex(shotIndex + 1)
      setCount(5)
      setSub('count')
    }, 2000)
    return () => window.clearTimeout(timer)
  }, [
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
  ])
}
