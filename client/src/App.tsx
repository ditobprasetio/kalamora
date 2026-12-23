import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { MotionConfig } from 'motion/react'
import { AdminLayout } from './components/AdminLayout'
import { CurtainTransition, PageReady } from './components/CurtainTransition'
import { LoadingPage } from './components/BrandLoader'
import { RequireAuth } from './components/RequireAuth'
import { Toast } from './components/Toast'
import { UserLayout } from './components/UserLayout'
import { useSmoothScroll, scrollToTop } from './lib/smoothScroll'

const GalleryPage = lazy(() =>
  import('./pages/GalleryPage').then((module) => ({ default: module.GalleryPage })),
)
const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((module) => ({ default: module.LandingPage })),
)
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })),
)
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })),
)
const PhotoboothPage = lazy(() =>
  import('./pages/PhotoboothPage').then((module) => ({
    default: module.PhotoboothPage,
  })),
)
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((module) => ({ default: module.RegisterPage })),
)
const TemplatesPage = lazy(() =>
  import('./pages/TemplatesPage').then((module) => ({
    default: module.TemplatesPage,
  })),
)
const AdminPhotosPage = lazy(() =>
  import('./pages/admin/AdminPhotosPage').then((module) => ({
    default: module.AdminPhotosPage,
  })),
)
const AdminTemplateEditorPage = lazy(() =>
  import('./pages/admin/AdminTemplateEditorPage').then((module) => ({
    default: module.AdminTemplateEditorPage,
  })),
)
const AdminTemplatesPage = lazy(() =>
  import('./pages/admin/AdminTemplatesPage').then((module) => ({
    default: module.AdminTemplatesPage,
  })),
)
const AdminUserPhotosPage = lazy(() =>
  import('./pages/admin/AdminUserPhotosPage').then((module) => ({
    default: module.AdminUserPhotosPage,
  })),
)
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminUsersPage').then((module) => ({
    default: module.AdminUsersPage,
  })),
)

function ScrollToTop() {
  const location = useLocation()
  useEffect(() => {
    scrollToTop()
  }, [location.pathname])
  return null
}

export default function App() {
  const location = useLocation()
  useSmoothScroll()

  return (
    <MotionConfig reducedMotion="user">
      <CurtainTransition>
        <ScrollToTop />
        <Suspense fallback={<LoadingPage />}>
          <Routes location={location}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              element={
                <RequireAuth>
                  <UserLayout />
                </RequireAuth>
              }
            >
              <Route path="/templates" element={<TemplatesPage />} />
              <Route path="/gallery" element={<GalleryPage />} />
            </Route>
            <Route
              path="/photobooth/:templateId"
              element={
                <RequireAuth>
                  <PhotoboothPage />
                </RequireAuth>
              }
            />
            <Route
              element={
                <RequireAuth adminOnly>
                  <AdminLayout />
                </RequireAuth>
              }
            >
              <Route path="/admin" element={<Navigate to="/admin/templates" replace />} />
              <Route path="/admin/templates" element={<AdminTemplatesPage />} />
              <Route path="/admin/templates/new" element={<AdminTemplateEditorPage />} />
              <Route
                path="/admin/templates/:id/edit"
                element={<AdminTemplateEditorPage />}
              />
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/users/:username" element={<AdminUserPhotosPage />} />
              <Route path="/admin/photos" element={<AdminPhotosPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <PageReady key={location.pathname} />
        </Suspense>
        <Toast />
      </CurtainTransition>
    </MotionConfig>
  )
}
