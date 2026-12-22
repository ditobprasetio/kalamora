let audioContext: AudioContext | null = null
let lastTickAt = 0

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!('AudioContext' in window)) return null
  if (!audioContext) {
    audioContext = new AudioContext()
  }
  return audioContext
}

export function unlockAudio(): void {
  const ctx = getContext()
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume()
  }
}

function playTone(
  ctx: AudioContext,
  options: {
    frequency: number
    endFrequency?: number
    startOffset: number
    duration: number
    volume: number
    type: OscillatorType
  },
): void {
  const start = ctx.currentTime + options.startOffset
  const end = start + options.duration
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = options.type
  oscillator.frequency.setValueAtTime(options.frequency, start)
  if (options.endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(options.endFrequency, end)
  }
  gain.gain.setValueAtTime(options.volume, start)
  gain.gain.exponentialRampToValueAtTime(0.0001, end)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(end + 0.02)
}

export function playTick(muted: boolean): void {
  if (muted) return
  const now = Date.now()
  if (now - lastTickAt < 80) return
  lastTickAt = now
  const ctx = getContext()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()
  playTone(ctx, {
    frequency: 620,
    endFrequency: 430,
    startOffset: 0,
    duration: 0.045,
    volume: 0.06,
    type: 'triangle',
  })
}

export function playShutter(muted: boolean): void {
  if (muted) return
  const ctx = getContext()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()
  playTone(ctx, {
    frequency: 1400,
    startOffset: 0,
    duration: 0.012,
    volume: 0.05,
    type: 'square',
  })
  playTone(ctx, {
    frequency: 210,
    endFrequency: 160,
    startOffset: 0.012,
    duration: 0.04,
    volume: 0.085,
    type: 'triangle',
  })
}

export function playSave(muted: boolean): void {
  if (muted) return
  const ctx = getContext()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()
  playTone(ctx, {
    frequency: 260,
    endFrequency: 200,
    startOffset: 0,
    duration: 0.05,
    volume: 0.06,
    type: 'triangle',
  })
}
