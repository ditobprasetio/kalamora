import { Link } from 'react-router'
import { toTemplateError } from '../../api/errors'
import { BrandLoader } from '../../components/BrandLoader'
import { Shell } from './Shell'

export function TemplateLoading({ backTo }: { backTo: string }) {
  return (
    <Shell backTo={backTo}>
      <BrandLoader label="Loading template" />
    </Shell>
  )
}

interface TemplateLoadErrorProps {
  backTo: string
  error: unknown
  retrying: boolean
  onRetry: () => void
}

export function TemplateLoadError({
  backTo,
  error,
  retrying,
  onRetry,
}: TemplateLoadErrorProps) {
  return (
    <Shell backTo={backTo}>
      <div className="flex flex-col gap-4">
        <h1 className="display-section text-ink-inverse">
          Could not load this template.
        </h1>
        <p className="max-w-md text-sm leading-6 text-ink-inverse-muted">
          {toTemplateError(error, 'load')}
        </p>
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          aria-busy={retrying}
          className="btn btn-primary min-h-11 w-full min-w-0 sm:w-auto sm:self-start"
        >
          {retrying ? 'Retrying…' : 'Retry'}
        </button>
        <Link
          to={backTo}
          className="btn btn-inverse-outline w-full sm:w-auto sm:self-start"
        >
          Back to templates
        </Link>
      </div>
    </Shell>
  )
}

export function TemplateNotFound({ backTo }: { backTo: string }) {
  return (
    <Shell backTo={backTo}>
      <div className="flex flex-col gap-4">
        <h1 className="display-section text-ink-inverse">Template not found.</h1>
        <p className="max-w-md text-sm leading-6 text-ink-inverse-muted">
          This template is not in the list. Go back and pick another one.
        </p>
        <Link
          to={backTo}
          className="btn btn-primary w-full sm:w-auto sm:self-start"
        >
          Back to templates
        </Link>
      </div>
    </Shell>
  )
}
