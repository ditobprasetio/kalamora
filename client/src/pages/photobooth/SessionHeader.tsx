import { Link } from 'react-router'
import { Icon } from '../../components/Icon'
import type { Facing } from '../../lib/camera'
import type { Stage } from './types'

interface SessionHeaderProps {
  backTo: string
  stage: Stage
  cameraStarting: boolean
  onFlip: () => void | Promise<void>
  facing: Facing
  muted: boolean
  onToggleMute: () => void
}

export function SessionHeader({
  backTo,
  stage,
  cameraStarting,
  onFlip,
  facing,
  muted,
  onToggleMute,
}: SessionHeaderProps) {
  return (
    <header className="border-b border-border-inverse">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Link to={backTo} className="btn btn-inverse-outline px-3">
          <Icon name="back" className="size-5" />
          Back
        </Link>
        <div className="flex items-center gap-2">
          {stage === 'shoot' && (
            <button
              type="button"
              onClick={() => void onFlip()}
              disabled={cameraStarting}
              aria-busy={cameraStarting}
              className="btn btn-inverse-outline px-3"
              aria-label={`Camera ${facing}. Switch camera.`}
            >
              <Icon name="flip-camera" className="size-5" />
              <span className="hidden sm:inline">Flip</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            className="btn btn-inverse-outline px-3"
            aria-pressed={!muted}
            aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
          >
            <Icon name="clock" className="size-5" />
            <span className="hidden sm:inline">{muted ? 'Sound off' : 'Sound on'}</span>
          </button>
        </div>
      </div>
    </header>
  )
}
