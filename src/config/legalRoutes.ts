/** Rutas públicas de documentos legales (T&C, privacidad). */

export const LEGAL_BASE_PATH = '/legal';
export const LEGAL_TERMS_PATH = '/legal/terminos';
export const LEGAL_PRIVACY_PATH = '/legal/privacidad';

export type LegalDocumentId = 'terminos' | 'privacidad';

export interface LegalDocumentMeta {
  id: LegalDocumentId;
  path: string;
  markdownBasename: string;
}

export const LEGAL_DOCUMENTS: Record<LegalDocumentId, LegalDocumentMeta> = {
  terminos: {
    id: 'terminos',
    path: LEGAL_TERMS_PATH,
    markdownBasename: 'terminos-y-condiciones',
  },
  privacidad: {
    id: 'privacidad',
    path: LEGAL_PRIVACY_PATH,
    markdownBasename: 'politica-de-privacidad',
  },
};

export function isLegalRoute(pathname: string): boolean {
  return pathname === LEGAL_BASE_PATH || pathname.startsWith(`${LEGAL_BASE_PATH}/`);
}

export function resolveLegalDocumentId(pathname: string): LegalDocumentId | null {
  const normalized = pathname.replace(/\/$/, '');
  if (normalized === LEGAL_TERMS_PATH) return 'terminos';
  if (normalized === LEGAL_PRIVACY_PATH) return 'privacidad';
  return null;
}
