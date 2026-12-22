import { Link, useParams } from 'react-router'
import { AdminPhotoCard } from '../../components/AdminPhotoCard'
import { Icon } from '../../components/Icon'
import { Reveal, Stagger, StaggerLi } from '../../components/Motion'
import { SplitReveal } from '../../components/SplitReveal'
import { GridLines } from '../../components/Technical'
import { formatDate } from '../../lib/format'
import { useAppStore } from '../../store/useAppStore'

export function AdminUserPhotosPage() {
  const { username } = useParams()
  const users = useAppStore((state) => state.users)
  const photos = useAppStore((state) => state.photos)

  const target = users.find(
    (user) => user.username.toLowerCase() === (username ?? '').toLowerCase(),
  )

  if (!target) {
    return (
      <div className="flex flex-col gap-5">
        <Link to="/admin/users" className="btn btn-secondary self-start">
          <Icon name="back" className="size-5" />
          Back to Users
        </Link>
        <div className="relative isolate flex flex-col items-start gap-3 overflow-hidden border-2 border-ink bg-surface-raised p-6 sm:p-8">
          <GridLines className="text-border-subtle" />
          <div className="relative flex flex-col items-start gap-2">
            <h1 className="text-2xl font-semibold">User not found.</h1>
            <p className="text-sm text-ink-muted">
              No account matches {username ? `@${username}` : 'that username'}.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const userPhotos = photos.filter(
    (photo) => photo.owner.toLowerCase() === target.username.toLowerCase(),
  )

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link to="/admin/users" className="btn btn-secondary self-start">
          <Icon name="back" className="size-5" />
          Back to Users
        </Link>
      </div>

      <section className="relative isolate overflow-hidden border-b-2 border-ink pb-5">
        <GridLines className="text-border-subtle" />
        <Reveal className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <SplitReveal
                as="h1"
                text={`@${target.username}`}
                className="break-all display-section text-ink"
                trigger="mount"
              />
              <span
                className={`mono-label inline-flex min-h-7 items-center px-2 ${
                  target.role === 'admin'
                    ? 'bg-ink text-ink-inverse'
                    : 'border border-ink text-ink'
                }`}
              >
                {target.role}
              </span>
            </div>
            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              <div className="flex flex-wrap gap-x-2 border-l-2 border-border-subtle pl-3">
                <dt className="text-ink-muted">Email</dt>
                <dd className="break-all">{target.email || 'Not set'}</dd>
              </div>
              <div className="flex flex-wrap gap-x-2 border-l-2 border-border-subtle pl-3">
                <dt className="text-ink-muted">Joined</dt>
                <dd className="mono-data">{formatDate(target.joinedAt)}</dd>
              </div>
            </dl>
          </div>
          <div className="border-l-2 border-ink pl-4">
            <p className="mono-label text-ink-muted">Photos</p>
            <p className="font-mono text-5xl font-semibold leading-none sm:text-6xl">
              {userPhotos.length.toString().padStart(2, '0')}
            </p>
          </div>
        </Reveal>
      </section>

      {userPhotos.length === 0 ? (
        <section className="relative isolate overflow-hidden border-2 border-ink bg-surface-raised">
          <GridLines className="text-border-subtle" />
          <Reveal className="relative flex flex-col items-start gap-4 p-6 sm:p-10">
            <img
              src="/brand/graphics/slot-frame.svg"
              alt=""
              className="h-16 w-16"
              width={64}
              height={64}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="text-2xl font-semibold sm:text-3xl">
                No photos from this user yet.
              </h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-ink-muted">
                Saved photobooth sessions will appear here with their template
                snapshot.
              </p>
            </div>
          </Reveal>
        </section>
      ) : (
        <Stagger>
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {userPhotos.map((photo, index) => (
            <StaggerLi key={photo.id}>
              <AdminPhotoCard photo={photo} index={index} />
            </StaggerLi>
          ))}
        </ul>
        </Stagger>
      )}
    </div>
  )
}
