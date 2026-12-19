import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { getInitialBulletinLocale } from '../../config/gameBulletinLocale';

/** Boletín MCM — respeta idioma guardado o el del juego al entrar. */
export function BulletinLocaleGate({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation();
  const previousLangRef = useRef(i18n.resolvedLanguage || i18n.language);

  useEffect(() => {
    const previous = previousLangRef.current;
    void i18n.changeLanguage(getInitialBulletinLocale(previous));

    return () => {
      void i18n.changeLanguage(previous);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <>{children}</>;
}
