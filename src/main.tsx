import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { shutdownMobileSimulator } from './config/mobilePreview'
import { initDeviceModeFromStorage } from './config/deviceMode'
import { initPerformanceModeFromStorage } from './config/performanceMode'
import { initSeasonalThemeFromStorage } from './config/seasonalTheme'
import { applyEmbedPreviewBootstrap } from './utils/embedPreviewBootstrap'
import { isGameAppRoute } from './config/siteUrls'
import { isInstalledPwa, tryImmersiveAppMode } from './utils/mobilePwa'
import './index.css'
import './i18n'
import './utils/preloadLoadingArt'
import { RootApp } from './RootApp'
import { GameProviders } from './GameProviders'
import { ErrorBoundary } from './components/ErrorBoundary'
import { LanguageGate } from './components/LanguageGate'
import { usePathname } from './hooks/usePathname'

shutdownMobileSimulator()
initDeviceModeFromStorage()
initPerformanceModeFromStorage()
initSeasonalThemeFromStorage()
applyEmbedPreviewBootstrap()

function AppShell() {
  const pathname = usePathname()

  if (isGameAppRoute(pathname)) {
    if (isInstalledPwa()) {
      tryImmersiveAppMode()
    }
    return (
      <GameProviders>
        <LanguageGate>
          <RootApp />
        </LanguageGate>
      </GameProviders>
    )
  }

  return (
    <LanguageGate>
      <RootApp />
    </LanguageGate>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  </StrictMode>,
)
