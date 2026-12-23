import { Link } from 'react-router'
import { Icon } from '../../components/Icon'
import type { ServerPhoto } from '../../api/types'
import type { Template } from '../../data/types'

interface ResultStageProps {
  template: Template
  resultPhoto: ServerPhoto
  filledCount: number
  downloadingResult: boolean
  onDownload: () => void | Promise<void>
  onReset: () => void
}

export function ResultStage({
  template,
  resultPhoto,
  filledCount,
  downloadingResult,
  onDownload,
  onReset,
}: ResultStageProps) {
  return (
          <div className="grid flex-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-10">
            <div className="min-w-0 lg:col-span-5">
              <h1 className="display-section text-ink-inverse">Session result</h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-ink-inverse-muted">
                Your photo is saved in your private gallery for 30 days.
              </p>

              <dl className="mt-6 divide-y divide-border-inverse border-y border-border-inverse text-sm">
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-ink-inverse-muted">Template</dt>
                  <dd className="font-medium">{resultPhoto.templateName}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-ink-inverse-muted">Slots filled</dt>
                  <dd className="mono-data font-medium">
                    {filledCount} of {template.slots.length}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-ink-inverse-muted">Dimensions</dt>
                  <dd className="mono-data font-medium">
                    {resultPhoto.width} × {resultPhoto.height}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-ink-inverse-muted">Expires</dt>
                  <dd className="mono-data font-medium">
                    {new Date(resultPhoto.expiresAt).toLocaleDateString('en-US', {
                      dateStyle: 'medium',
                    })}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-col gap-2">
                <Link to="/gallery" className="btn btn-primary w-full">
                  <Icon name="gallery" className="size-5" />
                  Open gallery
                </Link>
                <button
                  type="button"
                  onClick={() => void onDownload()}
                  disabled={downloadingResult}
                  aria-busy={downloadingResult}
                  className="btn btn-inverse-outline w-full"
                >
                  <Icon name="download" className="size-5" />
                  {downloadingResult ? 'Preparing download…' : 'Download'}
                </button>
                <button
                  type="button"
                  onClick={onReset}
                  className="btn btn-inverse-outline w-full"
                >
                  Take another
                </button>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <div className="mx-auto w-full max-w-sm border-2 border-ink-inverse bg-ink p-1.5 lg:mr-0 lg:ml-auto">
                <img
                  src={resultPhoto.imageUrl}
                  alt={`Finished photo for ${resultPhoto.templateName}`}
                  width={template.width}
                  height={template.height}
                  className="block h-auto w-full"
                />
              </div>
            </div>
          </div>
  )
}
