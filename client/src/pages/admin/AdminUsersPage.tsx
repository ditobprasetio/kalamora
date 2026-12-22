import { Link } from 'react-router'
import { GridLines } from '../../components/Technical'
import { SplitReveal } from '../../components/SplitReveal'
import { useAppStore } from '../../store/useAppStore'

export function AdminUsersPage() {
  const users = useAppStore((state) => state.users)
  const photos = useAppStore((state) => state.photos)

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
              Accounts in this prototype. Passwords are never shown or stored in the
              user table. Open a username to review that user’s photos.
            </p>
          </div>
          <div className="border-l-2 border-ink pl-4">
            <p className="mono-label text-ink-muted">Accounts</p>
            <p className="font-mono text-5xl font-semibold leading-none sm:text-6xl">
              {users.length.toString().padStart(2, '0')}
            </p>
          </div>
        </div>
      </section>

      <dl className="grid grid-cols-3 border-2 border-ink bg-surface">
        <div className="border-r-2 border-ink p-3 sm:p-4">
          <dt className="mono-label text-ink-muted">Total</dt>
          <dd className="mt-1 font-mono text-3xl font-semibold leading-none sm:text-4xl">
            {users.length.toString().padStart(2, '0')}
          </dd>
        </div>
        <div className="border-r-2 border-ink bg-ink p-3 sm:p-4">
          <dt className="mono-label text-ink-inverse-muted">Admins</dt>
          <dd className="mt-1 font-mono text-3xl font-semibold leading-none text-ink-inverse sm:text-4xl">
            {adminCount.toString().padStart(2, '0')}
          </dd>
        </div>
        <div className="p-3 sm:p-4">
          <dt className="mono-label text-ink-muted">Members</dt>
          <dd className="mt-1 font-mono text-3xl font-semibold leading-none text-ink-muted sm:text-4xl">
            {memberCount.toString().padStart(2, '0')}
          </dd>
        </div>
      </dl>

      {users.length === 0 ? (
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
                  Photos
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
              {users.map((user, index) => {
                const photoCount = photos.filter(
                  (photo) =>
                    photo.owner.toLowerCase() === user.username.toLowerCase(),
                ).length
                return (
                  <tr
                    key={user.username}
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
                        Photos
                      </span>
                      <span className="mono-data">{photoCount.toString().padStart(2, '0')}</span>
                    </td>
                    <td className="block py-1 sm:table-cell sm:px-3 sm:py-3">
                      <span className="mono-label mr-2 text-ink-muted sm:hidden">
                        Joined
                      </span>
                      <span className="mono-data">{user.joinedAt}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
