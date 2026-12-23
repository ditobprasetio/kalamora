import { Link } from 'react-router'
import type { ServerAdminPhoto } from '../api/types'
import { formatDate, remainingLabel } from '../lib/format'

export function AdminPhotoCard({
  photo,
  index,
}: {
  photo: ServerAdminPhoto
  index?: number
}) {
  return (
    <article className="flex min-w-0 flex-col border-2 border-ink bg-surface">
      <div className="flex items-center justify-between gap-2 border-b-2 border-ink bg-surface-raised px-3 py-2">
        <span className="mono-data text-xs font-semibold text-ink">
          {index !== undefined
            ? `Photo ${String(index + 1).padStart(2, '0')}`
            : 'Saved photo'}
        </span>
        <span className="mono-data text-xs text-ink-muted">
          {photo.width} × {photo.height} px
        </span>
      </div>
      <div className="bg-surface p-2">
        <div className="flex aspect-[4/5] w-full items-center justify-center overflow-hidden border-2 border-ink bg-surface-raised p-1.5">
          <img
            src={photo.imageUrl}
            alt={`${photo.templateName} photo by ${photo.owner.username}`}
            loading={index === 0 ? undefined : 'lazy'}
            fetchPriority={index === 0 ? 'high' : undefined}
            className="block h-full w-full object-contain"
          />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 border-t-2 border-ink p-3 sm:p-4">
        <div className="min-w-0">
          <h2 className="break-words text-base font-semibold leading-snug">
            {photo.templateName}
          </h2>
          <p className="mono-data mt-1 break-all text-xs text-ink-muted">
            {photo.templateSlug}
          </p>
        </div>
        <dl className="grid grid-cols-2 border-y border-border-subtle text-xs">
          <div className="py-2 pr-2">
            <dt className="text-ink-muted">Saved</dt>
            <dd className="mono-data mt-0.5 text-ink">
              {formatDate(photo.createdAt)}
            </dd>
          </div>
          <div className="border-l border-border-subtle pl-2 py-2">
            <dt className="text-ink-muted">Expires</dt>
            <dd className="mono-data mt-0.5 text-ink">
              {formatDate(photo.expiresAt)}
              <span className="mt-0.5 block text-ink-muted">
                {remainingLabel(photo.expiresAt)}
              </span>
            </dd>
          </div>
        </dl>
        <div className="border-t border-border-subtle pt-2 text-xs">
          <p className="mono-label text-ink-muted">Owner</p>
          <Link
            to={`/admin/users/${encodeURIComponent(photo.owner.username)}`}
            className="mt-1 inline-flex min-h-11 items-center break-all font-medium text-ink underline decoration-accent-strong decoration-2 underline-offset-4 hover:decoration-ink"
          >
            {photo.owner.username}
          </Link>
          {photo.owner.email && (
            <p className="break-all text-ink-muted">{photo.owner.email}</p>
          )}
        </div>
      </div>
    </article>
  )
}
