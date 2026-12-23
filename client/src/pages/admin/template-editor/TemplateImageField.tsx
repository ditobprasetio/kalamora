import type { ChangeEvent } from 'react'
import { BrandLoader } from '../../../components/BrandLoader'
import { Icon } from '../../../components/Icon'

interface TemplateImageFieldProps {
  hasImage: boolean
  width: number
  height: number
  previewUrl: string | null
  uploading: boolean
  uploadError: string
  busy: boolean
  onUpload: (event: ChangeEvent<HTMLInputElement>) => void | Promise<void>
  onRemove: () => void
}

export function TemplateImageField({
  hasImage,
  width,
  height,
  previewUrl,
  uploading,
  uploadError,
  busy,
  onUpload,
  onRemove,
}: TemplateImageFieldProps) {
  return (
    <div className="flex flex-col gap-2 border-2 border-border-subtle bg-surface-raised p-3">
      <label htmlFor="template-image" className="label">
        Template image
      </label>
      <input
        id="template-image"
        name="template-image"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={onUpload}
        disabled={busy}
        aria-busy={uploading}
        aria-describedby="template-image-help"
        className="block min-h-11 w-full min-w-0 border-2 border-ink bg-surface px-2 py-2 text-sm text-ink file:mr-3 file:min-h-9 file:cursor-pointer file:border-2 file:border-ink file:bg-surface file:px-3 file:text-sm file:font-medium file:text-ink"
      />
      <p id="template-image-help" className="text-xs leading-5 text-ink-muted">
        {hasImage
          ? `Current image: ${width} × ${height} px. Upload another file to replace it.`
          : 'Upload a PNG, JPEG, or WebP image from this computer.'}
      </p>
      {uploading && (
        <BrandLoader layout="inline" label="Reading image" />
      )}
      {uploadError && (
        <p role="alert" className="text-sm text-danger">
          {uploadError}
        </p>
      )}
      {hasImage && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
          <span className="mono-data border border-ink bg-surface px-2 py-1 text-xs text-ink">
            {width} × {height} px
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
            <Icon name="check" className="size-4" />
            {previewUrl ? 'Image ready' : 'Image loaded'}
          </span>
          {previewUrl && (
            <button
              type="button"
              className="btn btn-secondary min-h-11 min-w-0 px-3 text-xs sm:ml-auto"
              onClick={onRemove}
              disabled={busy}
            >
              Remove image
            </button>
          )}
        </div>
      )}
    </div>
  )
}
