import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from './context/AuthContext'
import { LoginPage } from './pages/LoginPage'
import { Dashboard } from './pages/Dashboard'
import { AdminDashboard } from './pages/AdminDashboard'
import { LoadingScreen } from './components/LoadingScreen'
import { isMobileSimulatorEnabled } from './config/mobilePreview'
import { DevPreviewControls, DevPreviewFab } from './components/dev/DevPreviewControls'

function usePathname() {
  const [path, setPath] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  )
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  return path
}

function App() {
  const { t } = useTranslation()
  const { currentUser, loading } = useAuth()
  const pathname = usePathname()
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/')

  const content = loading ? (
    <LoadingScreen message={t('app.loading.session')} />
  ) : !currentUser ? (
    <LoginPage />
  ) : isAdminRoute ? (
    <AdminDashboard />
  ) : (
    <Dashboard />
  )

  const simOn = isMobileSimulatorEnabled()

  return (
    <>
      {simOn && (
        <>
          <DevPreviewControls />
          <DevPreviewFab />
        </>
      )}
      <div
        className={`mcm-app-root h-full min-h-0 flex flex-col${simOn ? ' mcm-app-with-dev-bar' : ''}`}
      >
        {content}
      </div>
    </>
  )
}

export default App
