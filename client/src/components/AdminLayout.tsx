import { Link, Outlet, useNavigate } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { fetchOwnPhotos } from '../lib/adminQueries'
import { queryKeys } from '../lib/queryClient'
import { fetchAdminTemplates } from '../lib/templateQueries'
import { useAppStore } from '../store/useAppStore'
import { BrandLogo } from './BrandLogo'
import { NavTab } from './NavTab'

export function AdminLayout() {
  const user = useAppStore((state) => state.user)
  const templatesQuery = useQuery({
    queryKey: queryKeys.admin.templates,
    queryFn: fetchAdminTemplates,
  })
  const templates = templatesQuery.data ?? []
  const templateCount = templatesQuery.data ? templates.length : null
  const photosQuery = useQuery({
    queryKey: queryKeys.photos.own,
    queryFn: fetchOwnPhotos,
  })
  const photoCount = photosQuery.data?.total ?? null
  const logout = useAppStore((state) => state.logout)
  const navigate = useNavigate()
  const tryTemplate = templates.find((template) => template.isActive) ?? templates[0]

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-ink">
      <header className="sticky top-0 z-50 border-b-2 border-ink bg-surface">
        <div className="flex h-1.5 border-b border-ink" aria-hidden="true">
          <span className="w-1/4 bg-ink" />
          <span className="w-10 bg-accent-strong" />
          <span className="tick-pattern flex-1 bg-surface-raised" />
        </div>
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <Link
                to="/admin/templates"
                aria-label="Kalamora admin, go to templates"
                className="inline-flex min-h-11 shrink-0 items-center"
              >
                <BrandLogo variant="lockup" className="h-6 sm:h-7" />
              </Link>
              <span className="mono-label inline-flex min-h-7 shrink-0 items-center bg-ink px-2 text-ink-inverse">
                Admin
              </span>
            </div>
            <div className="order-3 grid w-full grid-cols-2 gap-2 sm:order-none sm:flex sm:w-auto sm:shrink-0 sm:items-center">
              <Link
                to="/templates"
                className="btn btn-secondary whitespace-nowrap px-2.5 text-xs sm:px-3 sm:text-sm"
              >
                User view
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-secondary whitespace-nowrap px-2.5 text-xs sm:px-3 sm:text-sm"
              >
                Log out
              </button>
            </div>
          </div>
          <nav
            aria-label="Admin navigation"
            className="-mb-[2px] flex items-stretch gap-4 overflow-x-auto border-t border-border-subtle"
          >
            <NavTab to="/admin/templates" layoutId="admin-nav-marker">
              Templates
            </NavTab>
            <NavTab to="/admin/users" layoutId="admin-nav-marker">
              Users
            </NavTab>
            <NavTab to="/admin/photos" layoutId="admin-nav-marker">
              Gallery
            </NavTab>
            {tryTemplate && (
              <Link
                to={`/photobooth/${tryTemplate.id}`}
                className="inline-flex min-h-11 shrink-0 items-center px-1 text-sm font-medium text-ink-muted hover:text-ink"
              >
                Try Photobooth
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-7">
        <Outlet />
      </main>
      {user && (
        <footer className="border-t-2 border-ink bg-surface">
          <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-ink-muted sm:px-6">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>Admin space</span>
              <span className="hidden h-3 w-px bg-border sm:inline-block" aria-hidden="true" />
              <span className="break-all font-medium text-ink">{user.username}</span>
              <span className="hidden h-3 w-px bg-border sm:inline-block" aria-hidden="true" />
              <span className="mono-data">
                {templateCount !== null
                  ? templateCount.toString().padStart(2, '0')
                  : '--'}{' '}
                {templateCount === 1 ? 'template' : 'templates'}
              </span>
              <span className="mono-data">
                {photoCount !== null ? photoCount.toString().padStart(2, '0') : '--'}{' '}
                {photoCount === 1 ? 'photo' : 'photos'}
              </span>
            </p>
            <p className="text-xs text-ink-muted">A pause, turned into a photo.</p>
          </div>
        </footer>
      )}
    </div>
  )
}
