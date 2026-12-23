import { useEffect, useRef, useState, type RefObject } from 'react'
import { unlockAudio } from '../../lib/audio'
import {
  cameraErrorMessage,
  requestCameraStream,
  type Facing,
} from '../../lib/camera'
import {
  readMutedPreference,
  writeMutedPreference,
} from '../../store/useAppStore'
import type { Stage } from './types'

export function stopStreamTracks(stream: MediaStream | null) {
  if (!stream) return
  for (const track of stream.getTracks()) track.stop()
}

interface UseCameraStreamOptions {
  stage: Stage
  aliveRef: RefObject<boolean>
}

export function useCameraStream({ stage, aliveRef }: UseCameraStreamOptions) {
  const [facing, setFacing] = useState<Facing>('front')
  const [muted, setMuted] = useState(readMutedPreference)
  const [streamVersion, setStreamVersion] = useState(0)
  const [cameraStarting, setCameraStarting] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const mutedRef = useRef(muted)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const requestSeqRef = useRef(0)

  useEffect(() => {
    mutedRef.current = muted
  }, [muted])

  useEffect(() => {
    if (stage === 'shoot') return
    requestSeqRef.current += 1
    stopStreamTracks(streamRef.current)
    streamRef.current = null
    const video = videoRef.current
    if (video) video.srcObject = null
  }, [stage])

  useEffect(() => {
    if (stage !== 'shoot') return
    const video = videoRef.current
    const stream = streamRef.current
    if (!video || !stream) return
    video.srcObject = stream
    const play = () => {
      void video.play().catch(() => undefined)
    }
    if (video.readyState >= 1) play()
    else video.addEventListener('loadedmetadata', play, { once: true })
    return () => {
      video.removeEventListener('loadedmetadata', play)
    }
  }, [stage, streamVersion])

  const stopCamera = () => {
    requestSeqRef.current += 1
    stopStreamTracks(streamRef.current)
    streamRef.current = null
    const video = videoRef.current
    if (video) video.srcObject = null
  }

  const openCamera = async (targetFacing: Facing): Promise<boolean> => {
    stopCamera()
    const requestId = ++requestSeqRef.current
    setCameraStarting(true)
    setCameraError(null)
    try {
      const media = await requestCameraStream(targetFacing)
      if (requestId !== requestSeqRef.current || !aliveRef.current) {
        stopStreamTracks(media)
        return false
      }
      streamRef.current = media
      setStreamVersion((value) => value + 1)
      setCameraStarting(false)
      return true
    } catch (error) {
      if (requestId !== requestSeqRef.current || !aliveRef.current) return false
      setCameraStarting(false)
      setCameraError(cameraErrorMessage(error))
      return false
    }
  }

  const retryShootCamera = async () => {
    if (cameraStarting) return
    await openCamera(facing)
  }

  const toggleFacing = async () => {
    if (cameraStarting) return
    const next = facing === 'front' ? 'back' : 'front'
    setFacing(next)
    if (stage === 'shoot') {
      await openCamera(next)
    }
  }

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    mutedRef.current = next
    writeMutedPreference(next)
    if (!next) unlockAudio()
  }

  return {
    facing,
    muted,
    mutedRef,
    videoRef,
    streamRef,
    requestSeqRef,
    streamVersion,
    cameraStarting,
    cameraError,
    setCameraError,
    setCameraStarting,
    stopCamera,
    openCamera,
    retryShootCamera,
    toggleFacing,
    toggleMute,
  }
}
