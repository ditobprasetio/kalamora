import { Link, Outlet, useNavigate } from 'react-router'
import { BrandLogo } from './BrandLogo'
import { NavTab } from './NavTab'
import { useAppStore } from '../store/useAppStore'

export function UserLayout() {
  const user = useAppStore((state) => state.user)
  const logout = useAppStore((state) => state.logout)
  const navigate = useNavigate()

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-ink">
      <header className="sticky top-0 z-50 border-b-2 border-ink bg-surface">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2.5">
            <Link
              to="/templates"
              aria-label="Kalamora, go to templates"
              className="inline-flex min-h-11 min-w-0 shrink-0 items-center"
            >
              <BrandLogo variant="lockup" className="h-6 sm:h-8" />
            </Link>
            <div className="flex shrink-0 items-center gap-2">
              {user?.role === 'admin' && (
                <button
                  type="button"
                  className="btn btn-secondary whitespace-nowrap px-2.5 text-xs sm:px-3 sm:text-sm"
                  onClick={() => navigate('/admin/templates')}
                >
                  Admin
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary whitespace-nowrap px-2.5 text-xs sm:px-3 sm:text-sm"
                onClick={() => {
                  logout()
                  navigate('/login', { replace: true })
                }}
              >
                Log out
              </button>
            </div>
          </div>
          <nav
            aria-label="User navigation"
            className="-mb-[2px] flex gap-4 overflow-x-auto border-t border-border-subtle"
          >
            <NavTab to="/templates" layoutId="user-nav-marker">
              Templates
            </NavTab>
            <NavTab to="/gallery" layoutId="user-nav-marker">
              Gallery
            </NavTab>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      <footer className="border-t-2 border-ink bg-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-6">
          <p className="text-xs text-ink-muted">
            Signed in as {user?.username} · {user?.role}
          </p>
          <p className="text-xs text-ink-muted">A pause, turned into a photo.</p>
        </div>
      </footer>
    </div>
  )
}
