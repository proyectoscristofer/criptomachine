import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import es from './locales/es.json';
import zh from './locales/zh.json';
import ru from './locales/ru.json';
import pl from './locales/pl.json';
import { getSavedLanguage, type AppLanguage } from './language';

const saved = getSavedLanguage();
const initialLng: AppLanguage | 'en' = saved ?? 'es';

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    es: { translation: es },
    zh: { translation: zh },
    ru: { translation: ru },
    pl: { translation: pl },
  },
  lng: initialLng,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
