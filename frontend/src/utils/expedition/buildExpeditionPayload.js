import { filterChecklist } from './filterChecklist';
import { buildFortFieldGuide, cleanExpeditionText as clean } from './fortFieldGuide';

export const BUDGET_RATES = [
  { id: 'transport', label: 'Transport estimate', perPerson: 300 },
  { id: 'food', label: 'Food & water', perPerson: 400 },
  { id: 'guide', label: 'Local guide allowance', perPerson: 150 },
  { id: 'reserve', label: 'Emergency reserve', perPerson: 200 },
];

export const money = value => '₹' + Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const idOf = fort => fort?._id || fort?.id;
const normalizeId = id => String(id || '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^murudjanjira$/, 'janjira');
const knownFee = input => {
  if (Number.isFinite(input) && input >= 0) return input;
  if (input && typeof input === 'object' && Number.isFinite(input.indian) && input.indian === input.foreigner && input.indian >= 0) return input.indian;
  if (typeof input !== 'string') return null;
  if (/^free\b/i.test(input.trim())) return 0;
  const amount = input.trim().match(/^(?:₹|INR\s*|Rs\.?\s*)([\d,]+(?:\.\d{1,2})?)(?:\s*(?:per person|\/person))?$/i);
  return amount ? Number(amount[1].replace(/,/g, '')) : null;
};

const recordedFee = fort => fort.visitInfo?.entryFee ?? fort.entryFee;

function feeLabel(fee) {
  const amount = knownFee(fee);
  const note = clean(fee?.note, 85);
  if (amount !== null) {
    const price = amount === 0 ? 'Free' : money(amount);
    return note ? price + ' / ' + note : price;
  }
  if (fee && typeof fee === 'object') {
    const rates = [
      Number.isFinite(fee.indian) && 'Indian visitors ' + money(fee.indian),
      Number.isFinite(fee.foreigner) && 'International visitors ' + money(fee.foreigner),
      note,
    ].filter(Boolean);
    if (rates.length) return rates.join(' / ');
  }
  return clean(fee, 130) || 'Check locally';
}

export function calculateBudget(days, group) {
  const rows = days.length ? BUDGET_RATES.map(rate => ({ ...rate, days: days.length })) : [];
  const unknownFees = new Set();
  const entries = new Map();
  for (const day of days) {
    const visited = new Set();
    for (const fort of day.forts || []) {
      const id = idOf(fort) || fort.name;
      if (visited.has(id)) continue;
      visited.add(id);
      const raw = recordedFee(fort);
      const fee = knownFee(raw);
      if (fee === null) unknownFees.add(fort.name);
      if (!(fee > 0)) continue;
      const key = id + ':' + fee;
      const previous = entries.get(key);
      entries.set(key, { id: 'entry', label: 'Entry: ' + fort.name, perPerson: fee, days: (previous?.days || 0) + 1 });
    }
  }
  const lines = [...rows, ...entries.values()].map(line => ({
    ...line, total: Math.round(line.perPerson * line.days * group * 100) / 100,
  }));
  const total = Math.round(lines.reduce((sum, line) => sum + line.total, 0) * 100) / 100;
  return { lines, perPerson: group ? total / group : 0, total, unknownFees: [...unknownFees] };
}

function routeKm(value) {
  if (typeof value === 'number') return value > 0 && Number.isFinite(value) ? value : null;
  const match = String(value || '').match(/^\s*(\d+(?:\.\d+)?)(?:\s*[-–]\s*\d+(?:\.\d+)?)?\s*(km|kilomet(?:er|re)s?)\b/i);
  return match && Number(match[1]) > 0 ? Number(match[1]) : null;
}

function recordedHours(value) {
  const match = String(value || '').match(/^(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?\s*(h(?:ours?|rs?)?|m(?:inutes?|ins?)?)\b/i);
  if (!match) return 0;
  return Number(match[2] || match[1]) / (match[3].toLowerCase().startsWith('m') ? 60 : 1);
}
const lookupRoutes = (fort, details) => {
  const routes = fort.trek?.routes?.filter(route => route.name || route.title);
  return routes?.length ? routes : details[idOf(fort)]?.trekRoutes || [];
};
const clock = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || '') ? value : '';
const isoDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && Number.isFinite(Date.parse(value)) ? value : '';
export const sentinelPlanNote = snapshot => snapshot
  ? [snapshot.simulated ? 'Simulated Sentinel rehearsal' : 'Sentinel', snapshot.routeName, snapshot.plan.hours + ' hours', snapshot.result.status].join(' / ')
  : '';

function dayDate(date, offset) {
  if (!date) return '';
  const day = new Date(date + 'T12:00:00Z');
  day.setUTCDate(day.getUTCDate() + offset);
  return day.toISOString().slice(0, 10);
}

export function buildExpeditionPayload({ forts = [], days = [], groupSize, season, startDate, assessment, details = {}, user, brief, packed, generatedAt = new Date() }) {
  const group = Math.max(1, Math.min(100, Math.trunc(Number(groupSize) || 1)));
  const date = isoDate(startDate);
  const month = Number(date.slice(5, 7));
  const resolvedSeason = season || (month ? month >= 6 && month <= 9 ? 'monsoon' : month >= 3 && month <= 5 ? 'summer' : 'winter' : '');

  const itinerary = days.length ? days : forts.length ? [{ forts }] : [];
  const selected = [...new Map(itinerary.flatMap(day => day.forts || []).filter(fort => fort?.name).map(fort => [idOf(fort) || fort.name, fort])).values()];
  const assessmentId = normalizeId(assessment?.plan?.fort);
  const fortRows = selected.map(fort => {
    const matches = !!assessmentId && assessmentId === normalizeId(idOf(fort));
    const routes = lookupRoutes(fort, details);
    const route = matches
      ? routes.find(candidate => (candidate.name || candidate.title) === assessment.routeName) || routes[assessment.plan.route]
      : routes[0];
    const detail = details[idOf(fort)] || details[normalizeId(idOf(fort))] || {};
    const guide = buildFortFieldGuide(fort, detail, route, routes);
    const routeDistance = matches ? assessment.routeDistance ?? route?.distance : route?.distance;
    const rawDistance = routeKm(routeDistance) ? routeDistance : fort.distance ?? fort.trek?.distance;
    const km = routeKm(rawDistance);
    const distance = km ? (typeof rawDistance === 'number' ? km + ' km' : clean(rawDistance, 90)) : 'Distance unavailable';
    const profile = route?.elevationProfile;
    const elevation = Array.isArray(profile) && profile.length > 1 && profile.every((point, i) =>
      Number.isFinite(point?.distanceKm) && Number.isFinite(point?.elevationM) && (!i || point.distanceKm > profile[i - 1].distanceKm))
      ? profile : null;
    const recordedGeometry = route?.routeGeoJSON || fort.routeGeoJSON;
    const verification = route?.routeVerification || fort.routeVerification;
    const geometry = verification?.status === 'verified' && verification.source && recordedGeometry?.type === 'FeatureCollection'
      && Array.isArray(recordedGeometry.features) && recordedGeometry.features.length && recordedGeometry.features.every(feature =>
        feature.geometry?.type === 'LineString' && Array.isArray(feature.geometry.coordinates) && feature.geometry.coordinates.length > 1 &&
        feature.geometry.coordinates.every(pair => Number.isFinite(pair?.[0]) && Number.isFinite(pair?.[1])))
      ? { source: clean(verification.source, 140), lines: recordedGeometry.features.map(feature => feature.geometry.coordinates) } : null;
    const fee = recordedFee(fort);
    return {
      id: idOf(fort) || fort.name, name: clean(fort.name, 100), district: clean(fort.location?.district, 65),
      altitude: clean(fort.altitude || (Number.isFinite(fort.height_m) ? fort.height_m + ' m' : ''), 45),
      difficulty: clean(route?.difficulty || fort.difficulty, 35), hours: clean(fort.timings || fort.visitInfo?.timings, 65),
      entry: feeLabel(fee),
      history: clean(fort.description || fort.history?.brief || fort.historicalSignificance, 580),
      rating: Number.isFinite(fort.rating) && fort.rating > 0 && fort.rating <= 5 ? fort.rating : null,
      // The bundled Janjira cover is a watermarked stock preview. Use the dossier illustration.
      image: fort.imageIllustrative || normalizeId(idOf(fort)) === 'janjira' ? null : fort.images?.[0],
      village: guide.village, guide,
      route: clean((matches && assessment.routeName) || route?.name || route?.title, 95),
      trailhead: clean(route?.startPoint, 90),
      duration: clean((matches && assessment.plan.hours ? assessment.plan.hours + ' hours planned' : '') || route?.duration || route?.time, 75),
      elevationGain: clean(route?.elevation, 90), distance, km, elevation, geometry,
      assessment: matches ? assessment : null,
      assessmentInput: {
        fort: { _id: idOf(fort), apiId: fort.apiId, location: { coordinates: fort.location?.coordinates },
          officialClosure: fort.officialClosure, closure: fort.closure, routeVerification: fort.routeVerification },
        route: route ? { difficulty: route.difficulty, distance: route.distance, duration: route.duration || route.time } : null,
        roundTripHours: /round[ -]?trip|including (?:the )?return|ascent and descent/i.test(route?.duration || route?.time || '')
          ? recordedHours(route.duration || route.time) || null : null,
      },
      brief: matches && brief?.fortId && normalizeId(brief.fortId) === normalizeId(idOf(fort)) && typeof brief.text === 'string'
        ? brief.text.slice(0, 1800).split('\n').map(line => clean(line)).filter(Boolean).join('\n') : '',
    };
  });
  const assessedDay = itinerary.findIndex((day, index) => dayDate(date, index) === assessment?.plan?.date &&
    (day.forts || []).some(fort => normalizeId(idOf(fort)) === assessmentId));
  const durationByDay = itinerary.map(day => (day.forts || []).reduce(
    (sum, fort) => sum + recordedHours(fortRows.find(row => row.id === (idOf(fort) || fort.name))?.duration), 0));
  const durationHours = Math.max(0, ...durationByDay);
  const startsAt = clock(itinerary[assessedDay]?.startTime);
  const returnByDay = itinerary.map((day, index) => {
    const start = clock(day.startTime);
    return start && durationByDay[index] ? Number(start.slice(0, 2)) + Number(start.slice(3)) / 60 + durationByDay[index] : 0;
  });
  const checklist = filterChecklist({
    season: resolvedSeason, difficulty: fortRows.map(fort => fort.difficulty).join(' '), durationHours,
    overnight: itinerary.some((day, i) => day.overnight === true || returnByDay[i] >= 24),
    late: returnByDay.some(time => time >= 17),
    packed: packed || (assessedDay >= 0 ? assessment.plan.gear : []) || [],
    required: assessedDay >= 0 ? assessment.result?.required : [],
    missing: assessedDay >= 0 ? assessment.result?.missing : [],
  });
  return {
    title: fortRows.length === 1 ? fortRows[0].name : 'Maharashtra fort expedition',
    forts: fortRows, group, date, season: clean(resolvedSeason || 'Not selected', 40),
    generatedAt: generatedAt.toISOString(), preparedFor: clean(user?.username, 60),
    code: 'MFG-' + generatedAt.getUTCFullYear() + '-' + generatedAt.getTime().toString(36).slice(-6).toUpperCase(),
    days: itinerary.map((day, i) => ({
      number: i + 1, date: dayDate(date, i), start: clock(day.startTime),
      notes: day.notes === sentinelPlanNote(assessment) ? '' : clean(day.notes, 380),
      forts: (day.forts || []).map(fort => fortRows.find(row => row.id === (idOf(fort) || fort.name))).filter(Boolean),
      sunset: i === assessedDay && startsAt === assessment.plan.time ? clock(assessment.sunset) : '',
      simulatedSunset: !!assessment?.simulated,
    })),
    budget: calculateBudget(itinerary, group), checklist,
  };
}
