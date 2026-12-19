import { useEffect } from 'react'
import { usePathname } from './hooks/usePathname'
import {
  GAME_APP_PATH,
  isGameAppRoute,
  isLandingRoute,
  MEDIA_NEWS_PATH,
} from './config/siteUrls'
import { isLegalRoute } from './config/legalRoutes'
import { GameApp } from './GameApp'
import { LandingPage } from './pages/LandingPage'
import { LegalSiteRouter } from './LegalSiteRouter'
import { NewsSiteRouter } from './NewsSiteRouter'

function useLegacyRouteRedirects(pathname: string) {
  useEffect(() => {
    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      const suffix = pathname.slice('/admin'.length) || ''
      window.location.replace(`${GAME_APP_PATH}/admin${suffix}`)
    }
  }, [pathname])
}

/** Enrutador raíz: landing en `/`, juego en `/game`, boletín en `/news`. */
export function RootApp() {
  const pathname = usePathname()
  useLegacyRouteRedirects(pathname)

  const isNewsRoute = pathname === MEDIA_NEWS_PATH || pathname.startsWith(`${MEDIA_NEWS_PATH}/`)

  if (isLandingRoute(pathname)) {
    return <LandingPage />
  }

  if (isLegalRoute(pathname)) {
    return <LegalSiteRouter />
  }

  if (isNewsRoute) {
    return <NewsSiteRouter />
  }

  if (isGameAppRoute(pathname)) {
    return <GameApp />
  }

  return (
    <div className="mcm-landing mcm-landing-notfound">
      <main className="mcm-landing-notfound-main">
        <h1>404</h1>
        <p>
          <a href="/">Cripto Machine</a>
        </p>
      </main>
    </div>
  )
}
