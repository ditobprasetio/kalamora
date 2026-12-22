import { Link } from 'react-router'
import { formatDate, remainingLabel } from '../lib/format'
import type { GalleryPhoto } from '../data/types'
import { useAppStore } from '../store/useAppStore'
import { TemplateArt } from './TemplateArt'

export function AdminPhotoCard({
  photo,
  index,
}: {
  photo: GalleryPhoto
  index?: number
}) {
  const owner = useAppStore((state) =>
    state.users.find(
      (user) => user.username.toLowerCase() === photo.owner.toLowerCase(),
    ),
  )

  return (
    <li className="flex min-w-0 flex-col border-2 border-ink bg-surface">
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
        <div className="border-2 border-ink bg-surface-raised p-1.5">
          <TemplateArt
            image={photo.image}
            width={photo.width}
            height={photo.height}
            slots={photo.slots}
            shots={photo.shots}
            transforms={photo.transforms}
            framed={false}
            className="border border-border-subtle"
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
        <dl className="grid grid-cols-3 border-y border-border-subtle text-xs">
          <div className="py-2 pr-2">
            <dt className="text-ink-muted">Slots</dt>
            <dd className="mono-data mt-0.5 text-ink">
              {photo.slots.length.toString().padStart(2, '0')}
            </dd>
          </div>
          <div className="border-l border-border-subtle px-2 py-2">
            <dt className="text-ink-muted">Saved</dt>
            <dd className="mono-data mt-0.5 text-ink">
              {formatDate(photo.createdAt)}
            </dd>
          </div>
          <div className="border-l border-border-subtle pl-2 py-2">
            <dt className="text-ink-muted">Storage</dt>
            <dd className="mono-data mt-0.5 text-ink">
              {remainingLabel(photo.expiresAt)}
            </dd>
          </div>
        </dl>
        <div className="border-t border-border-subtle pt-2 text-xs">
          <p className="mono-label text-ink-muted">Owner</p>
          <Link
            to={`/admin/users/${encodeURIComponent(photo.owner)}`}
            className="mt-1 inline-flex min-h-11 items-center break-all font-medium text-ink underline decoration-accent-strong decoration-2 underline-offset-4 hover:decoration-ink"
          >
            {photo.owner}
          </Link>
          {owner?.email && (
            <p className="break-all text-ink-muted">{owner.email}</p>
          )}
        </div>
      </div>
    </li>
  )
}
