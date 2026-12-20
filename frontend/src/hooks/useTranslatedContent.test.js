import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import i18n from '../i18n';
import useTranslatedContent from './useTranslatedContent';
import TranslationStatusBanner from '../components/TranslationStatusBanner';

const SAMPLE = { title: 'Raigad Fort', desc: 'Capital of the Maratha Empire.' };

function TestHarness({ scope = 'fort:raigad-test', lang = 'mr', content = SAMPLE }) {
  const tr = useTranslatedContent(scope, content, lang);
  return (
    <div>
      <TranslationStatusBanner
        lang={tr.lang}
        loading={tr.loading}
        isTranslated={tr.isTranslated}
        fallback={tr.fallback}
        showOriginal={tr.showOriginal}
        onToggleOriginal={() => tr.setShowOriginal((prev) => !prev)}
        onRetry={tr.retry}
      />
      <h1>{tr.data.title}</h1>
      <p>{tr.data.desc}</p>
    </div>
  );
}

describe('useTranslatedContent and TranslationStatusBanner', () => {
  beforeEach(() => {
    window.localStorage.clear();
    jest.restoreAllMocks();
  });

  test('returns English immediately without calling fetch', () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    render(
      <I18nextProvider i18n={i18n}>
        <TestHarness lang="en" scope="fort:raigad-en" />
      </I18nextProvider>
    );
    expect(screen.getByText('Raigad Fort')).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('fetches translation, caches it, and toggles original English cleanly', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        translated: true,
        cached: false,
        fallback: false,
        lang: 'mr',
        content: { title: 'रायगड किल्ला', desc: 'मराठा साम्राज्याची राजधानी.' },
      }),
    });

    const { unmount } = render(
      <I18nextProvider i18n={i18n}>
        <TestHarness lang="mr" scope="fort:raigad-mr" />
      </I18nextProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('रायगड किल्ला')).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /View original English/i }));
    expect(screen.getByText('Raigad Fort')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Show translation/i }));
    expect(screen.getByText('रायगड किल्ला')).toBeInTheDocument();

    unmount();

    // Second mount serves from memory/localStorage cache without fetching again
    render(
      <I18nextProvider i18n={i18n}>
        <TestHarness lang="mr" scope="fort:raigad-mr" />
      </I18nextProvider>
    );
    expect(screen.getByText('रायगड किल्ला')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  test('falls back cleanly to English when translation request fails', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('offline'));

    render(
      <I18nextProvider i18n={i18n}>
        <TestHarness lang="hi" scope="fort:raigad-hi-fail" />
      </I18nextProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/translation is unavailable/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Raigad Fort')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
  });
});
