import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { shutdownMobileSimulator } from './config/mobilePreview'
import { initDeviceModeFromStorage } from './config/deviceMode'
import { initPerformanceModeFromStorage } from './config/performanceMode'
import { applyEmbedPreviewBootstrap } from './utils/embedPreviewBootstrap'
import './index.css'
import './i18n'

shutdownMobileSimulator()
initDeviceModeFromStorage()
initPerformanceModeFromStorage()
applyEmbedPreviewBootstrap()
import App from './App.tsx'
import { ErrorBoundary } from './components/ErrorBoundary'
import { DeviceModeProvider } from './context/DeviceModeProvider'
import { PerformanceModeProvider } from './context/PerformanceModeProvider'
import { AuthProvider } from './context/AuthContext'
import { GameServerProvider } from './context/GameServerContext'
import { ToastProvider } from './context/ToastContext'
import { SoundProvider } from './context/SoundContext'
import { DeviceModeGate } from './components/DeviceModeGate'
import { MobileInstallGate } from './components/MobileInstallGate'
import { MobileLandscapePreview } from './components/dev/MobileLandscapePreview'
import { AppUpdateGate } from './components/AppUpdateGate'
import { LanguageGate } from './components/LanguageGate'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <SoundProvider>
      <LanguageGate>
      <DeviceModeProvider>
      <PerformanceModeProvider>
      <AuthProvider>
          <GameServerProvider>
          <ToastProvider>
            <AppUpdateGate>
              <MobileLandscapePreview>
                <DeviceModeGate>
                  <MobileInstallGate>
                    <App />
                  </MobileInstallGate>
                </DeviceModeGate>
              </MobileLandscapePreview>
            </AppUpdateGate>
          </ToastProvider>
          </GameServerProvider>
      </AuthProvider>
      </PerformanceModeProvider>
      </DeviceModeProvider>
      </LanguageGate>
      </SoundProvider>
    </ErrorBoundary>
  </StrictMode>,
)
