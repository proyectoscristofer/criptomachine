import { useState, useEffect } from 'react'
import { AuthProvider } from './context/AuthContext'
import { GameServerProvider } from './context/GameServerContext'
import { ToastProvider } from './context/ToastContext'
import { SoundProvider } from './context/SoundContext'
import { DeviceModeProvider } from './context/DeviceModeProvider'
import { PerformanceModeProvider } from './context/PerformanceModeProvider'
import { DeviceModeGate } from './components/DeviceModeGate'
import { MobileInstallGate } from './components/MobileInstallGate'
import { MobileLandscapePreview } from './components/dev/MobileLandscapePreview'
import { AppUpdateGate } from './components/AppUpdateGate'
import { SnowfallEffect } from './components/effects/SnowfallEffect'
import { getSeasonalTheme, subscribeSeasonalTheme } from './config/seasonalTheme'

interface GameProvidersProps {
  children?: React.ReactNode
}

/** Proveedores y puertas solo necesarios en `/game`. */
export function GameProviders({ children }: GameProvidersProps) {
  const [christmasTheme, setChristmasTheme] = useState(() => getSeasonalTheme() === 'christmas')

  useEffect(() => {
    return subscribeSeasonalTheme(() => {
      setChristmasTheme(getSeasonalTheme() === 'christmas')
    })
  }, [])

  return (
    <SoundProvider>
      <DeviceModeProvider>
        <PerformanceModeProvider>
          <AuthProvider>
            <GameServerProvider>
              <ToastProvider>
                <AppUpdateGate>
                  <MobileLandscapePreview>
                    <DeviceModeGate>
                      <MobileInstallGate>{children}</MobileInstallGate>
                    </DeviceModeGate>
                  </MobileLandscapePreview>
                </AppUpdateGate>
              </ToastProvider>
            </GameServerProvider>
          </AuthProvider>
        </PerformanceModeProvider>
      </DeviceModeProvider>
      {christmasTheme && <SnowfallEffect />}
    </SoundProvider>
  )
}
