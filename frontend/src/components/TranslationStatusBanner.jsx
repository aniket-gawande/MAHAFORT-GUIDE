import React from 'react';
import { useTranslation } from 'react-i18next';
import { FaGlobeAsia, FaRedo } from 'react-icons/fa';

const TranslationStatusBanner = ({
  lang,
  loading,
  isTranslated,
  fallback,
  showOriginal,
  onToggleOriginal,
  onRetry,
  className = '',
}) => {
  const { t } = useTranslation();

  if (!lang || lang === 'en') return null;

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex items-center gap-3 rounded-xl border border-saffron/30 bg-saffron/10 px-4 py-2.5 text-sm text-saffron ${className}`}
      >
        <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-saffron border-t-transparent" />
        <span className="font-medium">{t('translation.translating')}</span>
      </div>
    );
  }

  if (isTranslated) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-xs text-gray-300 ${className}`}
      >
        <span className="flex items-center gap-2">
          <FaGlobeAsia className="text-saffron" />
          <span>
            {showOriginal ? t('translation.showingOriginal') : t('translation.translatedLabel')}
          </span>
        </span>
        <button
          type="button"
          onClick={onToggleOriginal}
          className="rounded-lg border border-saffron/30 bg-saffron/10 px-3 py-1 font-semibold text-saffron transition-colors hover:bg-saffron/20"
        >
          {showOriginal ? t('translation.showTranslation') : t('translation.viewOriginal')}
        </button>
      </div>
    );
  }

  if (fallback) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200 ${className}`}
      >
        <span>{t('translation.unavailable')}</span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1 font-semibold text-amber-100 transition-colors hover:bg-amber-500/25"
          >
            <FaRedo size={10} /> {t('common.retry')}
          </button>
        )}
      </div>
    );
  }

  return null;
};

export default TranslationStatusBanner;
