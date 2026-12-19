import { useEffect } from 'react';
import { NewsSiteRouter } from './NewsSiteRouter';
import { NftsPage } from './pages/NftsPage';
import { NftsArticlePage } from './pages/NftsArticlePage';
import { NftsLocaleGate } from './components/nfts/NftsLocaleGate';
import { usePathname } from './hooks/usePathname';
import { MEDIA_NEWS_PATH } from './config/siteUrls';

function decodeRouteSlug(pathname: string, prefix: string): string | null {
  if (!pathname.startsWith(prefix) || pathname.length <= prefix.length) return null;
  return decodeURIComponent(pathname.slice(prefix.length).replace(/\/$/, ''));
}

export function MediaApp() {
  const pathname = usePathname();
  const isNewsRoute = pathname === MEDIA_NEWS_PATH || pathname.startsWith(`${MEDIA_NEWS_PATH}/`);
  const isNftsRoute = pathname === '/nfts' || pathname.startsWith('/nfts/');
  const nftsSlug = decodeRouteSlug(pathname, '/nfts/');

  useEffect(() => {
    if (pathname === '/' || pathname === '') {
      window.location.replace(MEDIA_NEWS_PATH);
    }
  }, [pathname]);

  if (pathname === '/' || pathname === '') {
    return null;
  }

  if (isNftsRoute) {
    return (
      <NftsLocaleGate>
        {nftsSlug ? <NftsArticlePage slug={nftsSlug} /> : <NftsPage />}
      </NftsLocaleGate>
    );
  }

  if (isNewsRoute) {
    return <NewsSiteRouter />;
  }

  return (
    <div className="mcm-news mcm-polkan">
      <main className="mcm-news-main">
        <div className="mcm-news-state">
          <h1>404</h1>
          <p>
            <a href={MEDIA_NEWS_PATH}>Polkan News</a>
          </p>
        </div>
      </main>
    </div>
  );
}
