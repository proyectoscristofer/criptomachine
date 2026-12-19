import { LegalDocumentPage } from './pages/LegalDocumentPage';
import { usePathname } from './hooks/usePathname';
import { resolveLegalDocumentId } from './config/legalRoutes';

/** Rutas de documentos legales en `/legal/terminos` y `/legal/privacidad`. */
export function LegalSiteRouter() {
  const pathname = usePathname();
  const documentId = resolveLegalDocumentId(pathname);

  if (!documentId) {
    return (
      <div className="mcm-landing mcm-landing-notfound">
        <main className="mcm-landing-notfound-main">
          <h1>404</h1>
          <p>
            <a href="/game">Cripto Machine</a>
          </p>
        </main>
      </div>
    );
  }

  return <LegalDocumentPage documentId={documentId} />;
}
