import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './media-i18n';
import './utils/preloadNftsFeed';
import { MediaApp } from './MediaApp';
import { ErrorBoundary } from './components/ErrorBoundary';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <MediaApp />
    </ErrorBoundary>
  </StrictMode>
);
