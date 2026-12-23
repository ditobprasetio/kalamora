import { Navigate, useLocation } from 'react-router'
import type { ReactNode } from 'react'
import { LoadingPage } from './BrandLoader'
import { useAppStore } from '../store/useAppStore'

interface RequireAuthProps {
  adminOnly?: boolean
  children: ReactNode
}

export function RequireAuth({ adminOnly = false, children }: RequireAuthProps) {
  const user = useAppStore((state) => state.user)
  const authStatus = useAppStore((state) => state.authStatus)
  const location = useLocation()

  if (authStatus === 'loading') {
    return <LoadingPage />
  }

  if (authStatus !== 'authenticated' || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/templates" replace />
  }

  return <>{children}</>
}
