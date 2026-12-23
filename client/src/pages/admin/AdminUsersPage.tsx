import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { toAdminDataError } from '../../api/errors'
import { BrandLoader } from '../../components/BrandLoader'
import { GridLines } from '../../components/Technical'
import { SplitReveal } from '../../components/SplitReveal'
import { formatDate } from '../../lib/format'
import { fetchAdminUsers } from '../../lib/adminQueries'
import { queryKeys } from '../../lib/queryClient'

export function AdminUsersPage() {
  const usersQuery = useQuery({
    queryKey: queryKeys.admin.users,
    queryFn: fetchAdminUsers,
  })
  const users = usersQuery.data?.users ?? []
  const totalCount = usersQuery.data?.total ?? users.length
  const truncated = Boolean(usersQuery.data?.truncated)
  const adminCount = users.filter((user) => user.role === 'admin').length
  const memberCount = users.length - adminCount

  return (
    <div className="flex flex-col gap-6">
      <section className="relative isolate overflow-hidden border-b-2 border-ink pb-5">
        <GridLines className="text-border-subtle" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0 max-w-2xl">
            <SplitReveal
              as="h1"
              text="Users"
              className="display-section text-ink"
              trigger="mount"
            />
            <p className="mt-3 max-w-xl text-sm leading-6 text-ink-muted sm:text-base">
              Registered accounts. Passwords are never shown. Open a username to
              review that user’s photos.
            </p>
          </div>
          <div className="border-l-2 border-ink pl-4">
            <p className="mono-label text-ink-muted">Accounts</p>
            <p className="font-mono text-5xl font-semibold leading-none sm:text-6xl">
              {usersQuery.data ? totalCount.toString().padStart(2, '0') : '--'}
            </p>
          </div>
        </div>
      </section>

      <dl className="grid grid-cols-3 border-2 border-ink bg-surface">
        <div className="border-r-2 border-ink p-3 sm:p-4">
          <dt className="mono-label text-ink-muted">Total</dt>
          <dd className="mt-1 font-mono text-3xl font-semibold leading-none sm:text-4xl">
            {usersQuery.data
              ? totalCount.toString().padStart(2, '0')
              : '--'}
          </dd>
        </div>
        <div className="border-r-2 border-ink bg-ink p-3 sm:p-4">
          <dt className="mono-label text-ink-inverse-muted">Admins</dt>
          <dd className="mt-1 font-mono text-3xl font-semibold leading-none text-ink-inverse sm:text-4xl">
            {usersQuery.data
              ? truncated
                ? '--'
                : adminCount.toString().padStart(2, '0')
              : '--'}
          </dd>
        </div>
        <div className="p-3 sm:p-4">
          <dt className="mono-label text-ink-muted">Members</dt>
          <dd className="mt-1 font-mono text-3xl font-semibold leading-none text-ink-muted sm:text-4xl">
            {usersQuery.data
              ? truncated
                ? '--'
                : memberCount.toString().padStart(2, '0')
              : '--'}
          </dd>
        </div>
      </dl>

      {truncated && (
        <p role="status" className="border-2 border-ink bg-surface px-3 py-2 text-sm text-ink-muted">
          Showing the first {users.length} of {totalCount} accounts. Role totals are hidden until the full list loads.
        </p>
      )}

      {usersQuery.isPending ? (
        <section
          aria-label="Loading users"
          className="relative isolate flex min-h-56 items-center justify-center overflow-hidden border-2 border-ink bg-surface-raised p-6"
        >
          <GridLines className="text-border-subtle" />
          <BrandLoader label="Loading users" />
        </section>
      ) : usersQuery.isError ? (
        <section
          role="alert"
          className="relative isolate overflow-hidden border-2 border-ink bg-surface-raised p-6 sm:p-8"
        >
          <GridLines className="text-border-subtle" />
          <div className="relative flex flex-col items-start gap-4">
            <h2 className="text-2xl font-semibold leading-tight">
              Could not load users.
            </h2>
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
      ) : users.length === 0 ? (
        <section className="border-2 border-ink bg-surface-raised p-6">
          <h2 className="text-xl font-semibold">No users yet.</h2>
          <p className="mt-2 text-sm text-ink-muted">
            Register an account to see it listed here.
          </p>
        </section>
      ) : (
        <div className="overflow-hidden border-2 border-ink bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="hidden sm:table-header-group">
              <tr className="border-b-2 border-ink bg-ink text-ink-inverse">
                <th
                  scope="col"
                  className="mono-label w-12 px-3 py-2.5 font-medium text-ink-inverse-muted"
                >
                  No.
                </th>
                <th
                  scope="col"
                  className="mono-label px-3 py-2.5 font-medium text-ink-inverse-muted"
                >
                  Username
                </th>
                <th
                  scope="col"
                  className="mono-label px-3 py-2.5 font-medium text-ink-inverse-muted"
                >
                  Email
                </th>
                <th
                  scope="col"
                  className="mono-label px-3 py-2.5 font-medium text-ink-inverse-muted"
                >
                  Role
                </th>
                <th
                  scope="col"
                  className="mono-label px-3 py-2.5 font-medium text-ink-inverse-muted"
                >
                  Joined
                </th>
              </tr>
            </thead>
            <tbody className="block sm:table-row-group">
              {users.map((user, index) => (
                <tr
                  key={user.id}
                  className="block border-b border-border-subtle p-4 last:border-b-0 sm:table-row sm:border-b sm:p-0"
                >
                  <td className="hidden py-2 sm:table-cell sm:px-3">
                    <span className="mono-data text-xs text-ink-muted">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </td>
                  <td className="block py-1 sm:table-cell sm:px-3 sm:py-3">
                    <span className="mono-label mr-2 text-ink-muted sm:hidden">
                      Username
                    </span>
                    <span className="mono-data mr-2 text-xs text-ink-muted sm:hidden">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <Link
                      to={`/admin/users/${encodeURIComponent(user.username)}`}
                      className="inline-flex min-h-11 items-center break-all font-medium text-ink underline decoration-accent-strong decoration-2 underline-offset-4 hover:decoration-ink sm:min-h-0"
                    >
                      {user.username}
                    </Link>
                  </td>
                  <td className="block py-1 sm:table-cell sm:px-3 sm:py-3">
                    <span className="mono-label mr-2 text-ink-muted sm:hidden">
                      Email
                    </span>
                    <span className="break-all">{user.email}</span>
                  </td>
                  <td className="block py-1 sm:table-cell sm:px-3 sm:py-3">
                    <span className="mono-label mr-2 text-ink-muted sm:hidden">
                      Role
                    </span>
                    <span
                      className={`inline-block border px-1.5 py-0.5 text-xs font-medium ${
                        user.role === 'admin'
                          ? 'border-ink bg-ink text-ink-inverse'
                          : 'border-border text-ink-muted'
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="block py-1 sm:table-cell sm:px-3 sm:py-3">
                    <span className="mono-label mr-2 text-ink-muted sm:hidden">
                      Joined
                    </span>
                    <span className="mono-data">
                      {formatDate(user.createdAt)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
