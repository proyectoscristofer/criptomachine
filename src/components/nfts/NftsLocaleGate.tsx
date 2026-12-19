import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { getNftsSiteLocale } from '../../config/nftsSiteLocale';

/** NFTS — idioma EN/RU aislado del juego. */
export function NftsLocaleGate({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation();
  const previousLangRef = useRef(i18n.resolvedLanguage || i18n.language);

  useEffect(() => {
    const previous = previousLangRef.current;
    void i18n.changeLanguage(getNftsSiteLocale());

    return () => {
      void i18n.changeLanguage(previous);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <>{children}</>;
}
