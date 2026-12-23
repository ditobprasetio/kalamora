import { Link, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { toAdminDataError } from '../../api/errors'
import { AdminPhotoCard } from '../../components/AdminPhotoCard'
import { BrandLoader } from '../../components/BrandLoader'
import { Icon } from '../../components/Icon'
import { Reveal, Stagger, StaggerLi } from '../../components/Motion'
import { SplitReveal } from '../../components/SplitReveal'
import { GridLines } from '../../components/Technical'
import { fetchAdminUserPhotos, fetchAdminUsers } from '../../lib/adminQueries'
import { formatDate } from '../../lib/format'
import { queryKeys } from '../../lib/queryClient'

export function AdminUserPhotosPage() {
  const { username } = useParams()
  const usersQuery = useQuery({
    queryKey: queryKeys.admin.users,
    queryFn: fetchAdminUsers,
  })
  const target = usersQuery.data?.users.find(
    (user) => user.username.toLowerCase() === (username ?? '').toLowerCase(),
  )
  const targetId = target?.id
  const photosQuery = useQuery({
    queryKey: queryKeys.admin.userPhotos(targetId ?? 0),
    queryFn: () => fetchAdminUserPhotos(targetId ?? 0),
    enabled: targetId !== undefined,
  })
  const photos = photosQuery.data?.photos ?? []

  const backLink = (
    <Link to="/admin/users" className="btn btn-secondary self-start">
      <Icon name="back" className="size-5" />
      Back to Users
    </Link>
  )

  if (usersQuery.isPending) {
    return (
      <div className="flex flex-col gap-5">
        {backLink}
        <section
          aria-label="Loading user"
          className="relative isolate flex min-h-56 items-center justify-center overflow-hidden border-2 border-ink bg-surface-raised p-6"
        >
          <GridLines className="text-border-subtle" />
          <BrandLoader label="Loading user" />
        </section>
      </div>
    )
  }

  if (usersQuery.isError) {
    return (
      <div className="flex flex-col gap-5">
        {backLink}
        <section
          role="alert"
          className="relative isolate overflow-hidden border-2 border-ink bg-surface-raised p-6 sm:p-8"
        >
          <GridLines className="text-border-subtle" />
          <div className="relative flex flex-col items-start gap-4">
            <h1 className="text-2xl font-semibold leading-tight">
              Could not load this user.
            </h1>
            <p className="max-w-md text-sm leading-6 text-ink-muted">
              {toAdminDataError(usersQuery.error, 'users')}
            </p>
            <button
              type="button"
              onClick={() => void usersQuery.refetch()}
              disabled={usersQuery.isFetching}
              aria-busy={usersQuery.isFetching}
              className="btn btn-primary min-h-11 w-full min-w-0 sm:w-auto"
            >
              {usersQuery.isFetching ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        </section>
      </div>
    )
  }

  if (!target) {
    return (
      <div className="flex flex-col gap-5">
        {backLink}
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

  return (
    <div className="flex flex-col gap-6">
      <div>{backLink}</div>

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
                <dd className="mono-data">{formatDate(target.createdAt)}</dd>
              </div>
            </dl>
          </div>
          <div className="border-l-2 border-ink pl-4">
            <p className="mono-label text-ink-muted">Photos</p>
            <p className="font-mono text-5xl font-semibold leading-none sm:text-6xl">
              {photosQuery.data
                ? photosQuery.data.total.toString().padStart(2, '0')
                : '--'}
            </p>
          </div>
        </Reveal>
      </section>

      {photosQuery.isPending ? (
        <section
          aria-label="Loading user photos"
          className="relative isolate flex min-h-56 items-center justify-center overflow-hidden border-2 border-ink bg-surface-raised p-6"
        >
          <GridLines className="text-border-subtle" />
          <BrandLoader label="Loading photos" />
        </section>
      ) : photosQuery.isError ? (
        <section
          role="alert"
          className="relative isolate overflow-hidden border-2 border-ink bg-surface-raised p-6 sm:p-8"
        >
          <GridLines className="text-border-subtle" />
          <div className="relative flex flex-col items-start gap-4">
            <h2 className="text-2xl font-semibold leading-tight">
              Could not load this user’s photos.
            </h2>
            <p className="max-w-md text-sm leading-6 text-ink-muted">
              {toAdminDataError(photosQuery.error, 'userPhotos')}
            </p>
            <button
              type="button"
              onClick={() => void photosQuery.refetch()}
              disabled={photosQuery.isFetching}
              aria-busy={photosQuery.isFetching}
              className="btn btn-primary min-h-11 w-full min-w-0 sm:w-auto"
            >
              {photosQuery.isFetching ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        </section>
      ) : photos.length === 0 ? (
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
            {photos.map((photo, index) => (
              <StaggerLi key={photo.id} className="min-w-0">
                <AdminPhotoCard photo={photo} index={index} />
              </StaggerLi>
            ))}
          </ul>
        </Stagger>
      )}
    </div>
  )
}
