import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '../locales/en/translation.json';
import ar from '../locales/ar/translation.json';

export const RTL_LANGUAGES = ['ar'];

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ar: { translation: ar },
  },
  lng: localStorage.getItem('preferred_language') || 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export function applyDirection(language: string) {
  const dir = RTL_LANGUAGES.includes(language) ? 'rtl' : 'ltr';
  document.documentElement.setAttribute('dir', dir);
  document.documentElement.setAttribute('lang', language);
}

i18n.on('languageChanged', (lng) => {
  applyDirection(lng);
  localStorage.setItem('preferred_language', lng);
});

applyDirection(i18n.language);

export default i18n;
