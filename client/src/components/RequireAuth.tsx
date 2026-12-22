import { Navigate, useLocation } from 'react-router'
import type { ReactNode } from 'react'
import { useAppStore } from '../store/useAppStore'

interface RequireAuthProps {
  adminOnly?: boolean
  children: ReactNode
}

export function RequireAuth({ adminOnly = false, children }: RequireAuthProps) {
  const user = useAppStore((state) => state.user)
  const location = useLocation()

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/templates" replace />
  }
  return <>{children}</>
}
