import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { getPolkanNewsLocale } from '../../config/polkanNewsLocale';

/** Polkan News — idioma EN/RU aislado del juego. */
export function PolkanLocaleGate({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation();
  const previousLangRef = useRef(i18n.resolvedLanguage || i18n.language);

  useEffect(() => {
    const previous = previousLangRef.current;
    void i18n.changeLanguage(getPolkanNewsLocale());

    return () => {
      void i18n.changeLanguage(previous);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <>{children}</>;
}
