import {forecastUrl} from '../sentinel/official';
import { fortDetailedData } from '../data/fortDetailedData';
import pilotMaps from '../data/pilotMaps.json';
import { savePack } from './offlineStore';
import { fortId, normalizeFort } from '../data/fortCatalogue';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const WEATHER_KEY = process.env.REACT_APP_OPENWEATHER_API_KEY;
const DEFAULT_CHECKLIST = ['Water for every group member', 'Charged phone and power bank', 'Torch or headlamp', 'First aid kit', 'Shoes with grip', 'Tell someone your route and return time'];

async function readJson(url) {
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(6500) });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}

async function fetchForecast(fort) {
  if (!WEATHER_KEY) return null;
  const { lat, lng } = fort.location?.coordinates || {};
  const query = Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))
    ? `lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`
    : `q=${encodeURIComponent((fort.location?.district || '').split('(')[0].trim())},IN`;
  if (!fort.location?.district) return null;
  const data = await readJson(`https://api.openweathermap.org/data/2.5/forecast?${query}&units=metric&appid=${WEATHER_KEY}`);
  return {
    source: 'OpenWeather forecast', area: data.city?.name || fort.location.district,
    downloadedAt: new Date().toISOString(),
    points: (data.list || []).slice(0, 8).map(item => ({
      time: new Date(item.dt * 1000).toISOString(), tempC: Math.round(item.main.temp),
      description: item.weather?.[0]?.description || 'Unknown', rainProbability: Math.round((item.pop || 0) * 100)
    }))
  };
}

export function verifiedGeometry(fort) {
  const geometry = fort.routeGeoJSON;
  const verification = fort.routeVerification;
  if (verification?.status !== 'verified' || !verification.source || geometry?.type !== 'FeatureCollection') return null;
  if (!geometry.features?.length || !geometry.features.every(f => f.geometry?.type === 'LineString' && f.geometry.coordinates?.length >= 2 &&
    f.geometry.coordinates.every(pair => Array.isArray(pair) && pair.length >= 2 && Number.isFinite(pair[0]) && Number.isFinite(pair[1])))) return null;
  return { geometry, source: verification.source, verifiedAt: verification.verifiedAt || null };
}

export async function buildTrekPack(fort, onProgress = () => {}, previous = null, refreshOnly = false) {
  if (!navigator.onLine) throw new Error('Connect to the internet to download or synchronize a trek pack.');
  if (process.env.NODE_ENV === 'production' && !('serviceWorker' in navigator)) throw new Error('This browser cannot reload the app offline. Use a PWA-capable browser.');
  if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
    const ready = await Promise.race([navigator.serviceWorker.ready, new Promise((_, reject) => setTimeout(() => reject(new Error('Offline app shell is not ready yet. Try again in a moment.')), 10000))]);
    if (!ready.active) throw new Error('Offline app shell is not active yet.');
  }
  onProgress(10, 'Loading fort information');
  let serverFort = null;
  try { serverFort = await readJson(`${API}/forts/${encodeURIComponent(fortId(fort._id))}`); } catch { /* static-only entry */ }
  const merged = serverFort ? normalizeFort(serverFort, fort) : normalizeFort(fort);
  const detail = fortDetailedData[fort._id] || (fortId(fort._id) === 'murud_janjira' ? fortDetailedData.janjira : null) || {};
  onProgress(35, 'Checking reviewed advisories');
  let advisories = [];
  let advisoryStatus = 'unavailable';
  try {
    const rows = await readJson(`${API}/safety/advisories/${encodeURIComponent(fortId(fort._id))}`);
    if (!Array.isArray(rows)) throw new Error('Invalid advisories');
    advisories = rows;
    advisoryStatus = 'downloaded';
  }
  catch { if (previous) { advisories = previous.advisories || []; advisoryStatus = 'stale'; } }
  onProgress(60, 'Collecting route and safety details');
  let forecast = previous?.forecast || null;
  onProgress(75, 'Checking optional forecast');
  const center=pilotMaps[fortId(fort._id)]?.center;
  const url=forecastUrl(center?{lat:center[1],lng:center[0]}:merged.location?.coordinates);
  const [short,daily]=await Promise.allSettled([
    fetchForecast(merged),url ? readJson(url.replace('forecast_days=16','forecast_days=3')) : Promise.resolve(null)
  ]);
  if(short.status==='fulfilled' && short.value)forecast=short.value;
  const sentinelWeather=daily.status==='fulfilled' && daily.value?.daily && daily.value?.hourly
    ? {at:Date.now(),data:daily.value} : previous?.sentinelWeather || null;
  const now = new Date().toISOString();
  const pack = {
    id: fort._id, name: merged.name, district: merged.location?.district || 'Unknown',
    downloadedAt: previous?.downloadedAt || now,
    lastSynced: serverFort && advisoryStatus === 'downloaded' ? now : previous?.lastSynced || null,
    fort: {
      name: merged.name, description: merged.description || '', type: merged.type || '', difficulty: merged.difficulty || merged.trek?.routes?.[0]?.difficulty || 'Unknown',
      altitude: merged.altitude || '', location: merged.location || {}, timings: merged.timings || '',
      entryFee: merged.entryFee || '', bestTimeToVisit: merged.bestTimeToVisit || '',
      routes: merged.trek?.routes?.some(route => route.name || route.description) ? merged.trek.routes : detail.trekRoutes || merged.routes || previous?.fort?.routes || [], history: merged.history || null,
      historicalSignificance: merged.historicalSignificance || ''
    },
    map: pilotMaps[fortId(fort._id)] || null,
    historicalTimeline: detail.timeline || [],
    checklist: detail.trekEssentials?.length ? detail.trekEssentials : DEFAULT_CHECKLIST,
    safetyNotes: detail.safetyAlerts || merged.safetyAlerts || [],
    baseVillage: merged.location?.baseVillage || detail.baseVillage || null,
    emergencyContacts: merged.emergencyContacts || [],
    itinerary: previous?.itinerary || null,
    itinerarySavedAt: previous?.itinerarySavedAt || null,
    geometry: serverFort ? verifiedGeometry(merged) : verifiedGeometry(merged) || previous?.geometry || null,
    advisories, advisoryStatus, sentinelWeather,
    advisoriesAt: advisoryStatus==='downloaded'?now:previous?.advisoriesAt || null,
    forecast
  };
  onProgress(90, 'Saving on this device');
  const saved = await savePack(pack, refreshOnly ? previous : null);
  if (!saved) return previous;
  onProgress(100, 'Ready offline');
  return saved;
}

export const isStale = (date, hours) => !date || !Number.isFinite(new Date(date).getTime()) || Date.now() - new Date(date).getTime() > hours * 60 * 60 * 1000;
