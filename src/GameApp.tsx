import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from './context/AuthContext'
import { useGameServer } from './context/GameServerContext'
import { useUserData } from './hooks/useUserData'
import { needsProfileSetup } from './utils/profileValidation'
import { ProfileSetupModal } from './components/onboarding/ProfileSetupModal'
import { captureReferralFromUrl } from './utils/referralStorage'
import { LoginPage } from './pages/LoginPage'
import { ServerSelectionPage } from './pages/ServerSelectionPage'
import { ServerConnectingPage } from './pages/ServerConnectingPage'
import { Dashboard } from './pages/Dashboard'
import { AdminDashboard } from './pages/AdminDashboard'
import { SimpleLoadingScreen } from './components/SimpleLoadingScreen'
import { GameIntroVideoScreen } from './components/loading/GameIntroVideoScreen'
import { IntroAudioGate } from './components/loading/IntroAudioGate'
import { SponsorIntroScreen } from './components/loading/SponsorIntroScreen'
import { isGameIntroVideoEnabled } from './config/gameIntroVideo'
import { isMobileSimulatorEnabled } from './config/mobilePreview'
import { DevPreviewControls, DevPreviewFab } from './components/dev/DevPreviewControls'
import { usePathname } from './hooks/usePathname'
import { GAME_APP_PATH } from './config/siteUrls'
import { isWhitepaperRoute } from './config/whitepaperRoute'
import { WhitepaperPage } from './pages/WhitepaperPage'
import { isManualRoute } from './config/manualRoute'
import { ManualPage } from './pages/ManualPage'
import { ShopExtraActivationProvider } from './context/ShopExtraActivationContext'

export function GameApp() {
  const { t } = useTranslation()
  const pathname = usePathname()
  const { currentUser, loading: authLoading, isLocalMode } = useAuth()
  const { userData, loading: userDataLoading } = useUserData()
  const {
    selectedServer,
    ready: serverReady,
    isConnecting,
    awaitingConnectAck,
  } = useGameServer()
  const showProfileSetup =
    Boolean(currentUser) && !isLocalMode && !userDataLoading && needsProfileSetup(userData)
  const [introVideoDone, setIntroVideoDone] = useState(false)
  const [sponsorIntroDone, setSponsorIntroDone] = useState(false)

  useEffect(() => {
    captureReferralFromUrl()
  }, [])

  const isAdminRoute =
    pathname === `${GAME_APP_PATH}/admin` || pathname.startsWith(`${GAME_APP_PATH}/admin/`)

  const isWhitepaper = isWhitepaperRoute(pathname)
  const isManual = isManualRoute(pathname)

  const sessionLoading =
    authLoading || (Boolean(currentUser) && (!serverReady || userDataLoading))

  const showIntroVideo = !isAdminRoute && !isWhitepaper && !isManual && isGameIntroVideoEnabled() && !introVideoDone
  const showSponsorIntro = !isAdminRoute && !isWhitepaper && !isManual && !showIntroVideo && !sponsorIntroDone

  let content

  if (isManual) {
    content = <ManualPage />
  } else if (isWhitepaper) {
    content = <WhitepaperPage />
  } else if (showIntroVideo) {
    content = <GameIntroVideoScreen onComplete={() => setIntroVideoDone(true)} />
  } else if (showSponsorIntro) {
    content = <SponsorIntroScreen onComplete={() => setSponsorIntroDone(true)} />
  } else if (sessionLoading) {
    content = <SimpleLoadingScreen message={t('app.loading.session')} />
  } else if (!currentUser) {
    content = <LoginPage />
  } else if (showProfileSetup) {
    content = <ProfileSetupModal open />
  } else if (isAdminRoute) {
    content = <AdminDashboard />
  } else if (isConnecting || awaitingConnectAck) {
    content = <ServerConnectingPage />
  } else if (!selectedServer) {
    content = <ServerSelectionPage />
  } else {
    content = <Dashboard />
  }

  const simOn = isMobileSimulatorEnabled()
  const blockGameAudio = showIntroVideo || showSponsorIntro

  return (
    <>
      <IntroAudioGate active={blockGameAudio} />
      {simOn && (
        <>
          <DevPreviewControls />
          <DevPreviewFab />
        </>
      )}
      <ShopExtraActivationProvider>
        <div
          className={`mcm-app-root h-full min-h-0 flex flex-col${simOn ? ' mcm-app-with-dev-bar' : ''}`}
        >
          {content}
        </div>
      </ShopExtraActivationProvider>
    </>
  )
}
