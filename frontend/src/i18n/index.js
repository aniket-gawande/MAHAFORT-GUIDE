import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import en from './locales/en.json';
import mr from './locales/mr.json';
import hi from './locales/hi.json';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', short: 'EN', label: 'English', speechLang: 'en-IN', locale: 'en-IN' },
  { code: 'mr', short: 'म', label: 'मराठी', speechLang: 'mr-IN', locale: 'mr-IN' },
  { code: 'hi', short: 'हि', label: 'हिंदी', speechLang: 'hi-IN', locale: 'hi-IN' },
];

export const normalizeLang = (raw) => {
  const code = String(raw || 'en').toLowerCase().split(/[-_]/)[0];
  return SUPPORTED_LANGUAGES.some((l) => l.code === code) ? code : 'en';
};

export const getLangMeta = (raw) => {
  const code = normalizeLang(raw);
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
};

const syncHtmlLang = (lng) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = normalizeLang(lng);
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      mr: { translation: mr },
      hi: { translation: hi },
    },
    supportedLngs: ['en', 'mr', 'hi'],
    nonExplicitSupportedLngs: true,
    load: 'languageOnly',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'mahafort_lang',
      caches: ['localStorage'],
    },
    returnNull: false,
  });

syncHtmlLang(i18n.resolvedLanguage || i18n.language);
i18n.on('languageChanged', syncHtmlLang);

export default i18n;

