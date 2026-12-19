import { staticForts } from './staticForts';

const nameKey = name => name?.toLowerCase().replace(/[-_\s]+/g, ' ').trim();
const aliases = new Map([['janjira', 'murud_janjira'], ['murud-janjira', 'murud_janjira']]);

export const fortId = id => aliases.get(id) || id;

export function findLocalFort(id) {
  return staticForts.find(fort => fortId(fort._id) === fortId(id) ||
    nameKey(fort.name) === nameKey(id));
}

function formatFee(value) {
  if (typeof value === 'string') return value;
  if (Number.isFinite(value)) return value === 0 ? 'Free' : '₹' + value;
  if (!value || typeof value !== 'object') return undefined;
  const { indian, foreigner, note } = value;
  const fees = [Number.isFinite(indian) && ('Indian visitors ₹' + indian),
    Number.isFinite(foreigner) && ('International visitors ₹' + foreigner)].filter(Boolean);
  const base = indian === 0 && foreigner === 0 ? 'Free' : fees.join(' / ');
  return [base, typeof note === 'string' && note].filter(Boolean).join(' · ') || undefined;
}

export function normalizeFort(source, local = findLocalFort(source._id)) {
  const location = typeof source.location === 'string' ? { district: source.district, label: source.location } : source.location;
  const entryFee = source.entryFee ?? source.visitInfo?.entryFee ?? local?.entryFee;
  return {
    ...local,
    ...source,
    _id: fortId(source._id),
    location: { ...local?.location, ...location },
    images: local?.images?.length ? local.images : (source.images || []).filter(image => /^https:\/\//i.test(image)),
    description: source.description || source.summary || local?.description,
    difficulty: source.difficulty || local?.difficulty || source.trek?.difficulty || source.trek?.routes?.[0]?.difficulty || 'Unknown',
    altitude: source.altitude || (Number.isFinite(source.height_m) ? source.height_m + ' m' : local?.altitude),
    timings: source.timings || source.visitInfo?.timings || local?.timings,
    entryFee: formatFee(entryFee),
    bestTimeToVisit: source.bestTimeToVisit || source.visitInfo?.bestTime || local?.bestTimeToVisit || source.trek?.bestTime?.join(', '),
    historicalSignificance: source.historicalSignificance || source.history?.significance || local?.historicalSignificance,
  };
}

export function mergeCatalogue(server = []) {
  const localByName = new Map(staticForts.map(fort => [nameKey(fort.name), fort]));
  const merged = new Map(staticForts.map(fort => [fortId(fort._id), normalizeFort(fort)]));
  for (const fort of server) {
    if (!fort?._id || !fort.name) continue;
    const local = findLocalFort(fort._id) || localByName.get(nameKey(fort.name));
    if (local) merged.delete(fortId(local._id));
    merged.set(fortId(fort._id), normalizeFort(fort, local));
  }
  return [...merged.values()];
}

export function recordedDuration(fort) {
  const route = fort.trek?.routes?.[0];
  return route?.duration || route?.time || fort.trek?.time || fort.timeToVisit;
}
