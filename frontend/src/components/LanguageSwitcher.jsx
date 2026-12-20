import React from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { SUPPORTED_LANGUAGES, normalizeLang } from '../i18n';

export default function LanguageSwitcher({ variant = 'compact', className = '' }) {
  const { i18n, t } = useTranslation();
  const current = normalizeLang(i18n.resolvedLanguage || i18n.language);

  const handleChange = (lang) => {
    if (lang.code === current) return;
    i18n.changeLanguage(lang.code);
    toast.success(`${lang.label}`, { id: 'lang-switch', duration: 1800 });
  };

  if (variant === 'cards') {
    return (
      <div
        role="group"
        aria-label={t('nav.language')}
        className={`grid grid-cols-3 gap-2.5 ${className}`}
      >
        {SUPPORTED_LANGUAGES.map((lang) => {
          const active = lang.code === current;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleChange(lang)}
              aria-pressed={active}
              className={`profile-lang-option ${active ? 'active' : ''}`}
            >
              <span className="profile-lang-native">{lang.label}</span>
              <span className="profile-lang-code">{lang.code.toUpperCase()}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label={t('nav.language')}
      className={`inline-flex shrink-0 items-center rounded-full border border-white/15 bg-white/5 p-0.5 ${className}`}
    >
      {SUPPORTED_LANGUAGES.map((lang) => {
        const active = lang.code === current;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => handleChange(lang)}
            aria-pressed={active}
            aria-label={lang.label}
            title={lang.label}
            className={`min-h-8 min-w-8 rounded-full px-2 text-xs font-bold transition-colors ${
              active
                ? 'bg-saffron text-royal-black shadow-sm'
                : 'text-gray-200 hover:bg-white/10 hover:text-white'
            }`}
          >
            {lang.short}
          </button>
        );
      })}
    </div>
  );
}
