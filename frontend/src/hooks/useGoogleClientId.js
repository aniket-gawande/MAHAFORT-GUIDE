import { useEffect, useState } from 'react';

const api = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const usable = value => typeof value === 'string' && /^[\w-]+\.apps\.googleusercontent\.com$/.test(value);
const buildClientId = process.env.REACT_APP_GOOGLE_CLIENT_ID;

export default function useGoogleClientId() {
  const [clientId, setClientId] = useState(usable(buildClientId) ? buildClientId : '');
  useEffect(() => {
    const controller = new AbortController();
    fetch(api + '/auth/config', { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6500)]), cache: 'no-store' })
      .then(response => response.ok ? response.json() : null)
      .then(config => {
        if (!controller.signal.aborted && usable(config?.googleClientId)) setClientId(config.googleClientId);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return clientId;
}
