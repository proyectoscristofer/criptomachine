import { NewsPage } from './pages/NewsPage';
import { NewsArticlePage } from './pages/NewsArticlePage';
import { BulletinLocaleGate } from './components/news/BulletinLocaleGate';
import { usePathname } from './hooks/usePathname';
import { MEDIA_NEWS_PATH } from './config/siteUrls';

function decodeRouteSlug(pathname: string, prefix: string): string | null {
  if (!pathname.startsWith(prefix) || pathname.length <= prefix.length) return null;
  return decodeURIComponent(pathname.slice(prefix.length).replace(/\/$/, ''));
}

/** Rutas del boletín informativo en `/news` y `/news/:slug`. */
export function NewsSiteRouter() {
  const pathname = usePathname();
  const newsSlug = decodeRouteSlug(pathname, `${MEDIA_NEWS_PATH}/`);

  return (
    <BulletinLocaleGate>
      {newsSlug ? <NewsArticlePage slug={newsSlug} /> : <NewsPage />}
    </BulletinLocaleGate>
  );
}
