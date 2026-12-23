import { Link } from 'react-router'
import type { PhotoUploadErrorInfo } from '../../api/errors'

interface UploadErrorStageProps {
  uploadError: PhotoUploadErrorInfo
  backTo: string
  onRetry: () => void
}

export function UploadErrorStage({
  uploadError,
  backTo,
  onRetry,
}: UploadErrorStageProps) {
  return (
          <div className="flex flex-1 items-center justify-center py-6">
            <div className="w-full max-w-lg border-2 border-accent p-5 sm:p-6">
              <h1 className="text-2xl font-semibold sm:text-3xl">
                {uploadError.templateUnavailable
                  ? 'Template is no longer available'
                  : 'Could not save your photo'}
              </h1>
              <p
                role="alert"
                className="mt-3 text-sm leading-6 text-ink-inverse-muted"
              >
                {uploadError.templateUnavailable
                  ? 'Return to templates to start a new session.'
                  : uploadError.message}
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                {!uploadError.templateUnavailable && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="btn btn-primary w-full sm:w-auto"
                  >
                    Retry
                  </button>
                )}
                <Link
                  to={uploadError.templateUnavailable ? '/templates' : backTo}
                  className="btn btn-inverse-outline w-full sm:w-auto"
                >
                  {uploadError.templateUnavailable ? 'Back to templates' : 'Back'}
                </Link>
              </div>
            </div>
          </div>
  )
}
