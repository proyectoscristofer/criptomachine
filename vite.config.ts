import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

const sharedServer = {
  host: true,
  strictPort: true,
  proxy: {
    '/api/polkan-rss': {
      target: 'https://www.bits.media',
      changeOrigin: true,
      rewrite: () => '/rss2/',
    },
    '/api/gaming-rss': {
      target: 'https://cryptogames.gg',
      changeOrigin: true,
      rewrite: () => '/category/crypto-games/news/feed/',
    },
  },
}

const STATIC_EXT = /\.[a-z0-9]{2,8}$/i;

function isMediaSpaRoute(pathname: string): boolean {
  if (STATIC_EXT.test(pathname)) return false;
  if (pathname === '/' || pathname === '/index.html') return true;
  if (pathname === '/news' || pathname.startsWith('/news/')) return true;
  if (pathname === '/nfts' || pathname.startsWith('/nfts/')) return true;
  return false;
}

function isGameSpaRoute(pathname: string): boolean {
  if (STATIC_EXT.test(pathname)) return false;
  if (pathname === '/' || pathname === '/index.html') return true;
  if (pathname === '/news' || pathname.startsWith('/news/')) return true;
  if (pathname === '/game' || pathname.startsWith('/game/')) return true;
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return true;
  if (pathname === '/legal' || pathname.startsWith('/legal/')) return true;
  return false;
}

function spaDevEntry(htmlFile: string, matchRoute: (pathname: string) => boolean): Plugin {
  return {
    name: `spa-dev-entry-${htmlFile}`,
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url?.split('?')[0] ?? '';
        if (matchRoute(url)) {
          req.url = `/${htmlFile}`;
        }
        next();
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const isMedia = mode === 'media'

  return {
    plugins: [
      react(),
      ...(isMedia ? [spaDevEntry('media.html', isMediaSpaRoute)] : [spaDevEntry('index.html', isGameSpaRoute)]),
    ],
    define: {
      'import.meta.env.VITE_APP_TARGET': JSON.stringify(isMedia ? 'media' : 'game'),
    },
    server: {
      ...sharedServer,
      port: isMedia ? 5174 : 5173,
    },
    preview: {
      host: true,
      port: isMedia ? 4174 : 4173,
      strictPort: true,
    },
    build: {
      outDir: isMedia ? 'dist-media' : 'dist',
      emptyOutDir: true,
      rollupOptions: {
        input: {
          index: isMedia ? resolve(__dirname, 'media.html') : resolve(__dirname, 'index.html'),
        },
      },
    },
  }
})
