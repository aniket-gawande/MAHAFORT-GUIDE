import { resolveFortDestination } from '../../data/fortCoordinates';

export const cleanExpeditionText = (value, max = 600) => typeof value === 'string' || Number.isFinite(value)
  ? String(value).replace(/\p{Extended_Pictographic}|\p{Regional_Indicator}|[\uFE0E\uFE0F\u200D\u20E3]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max)
  : '';

const clean = cleanExpeditionText;
const array = value => Array.isArray(value) ? value : [];
const candidates = (primary, fallback) => array(primary).length ? primary : array(fallback);

function navigation(fort, route, village) {
  const pin = resolveFortDestination(fort);
  const namedStop = clean(route?.startPoint, 100)
    || clean((route?.name || route?.title || '').match(/^Via (.+?\b(?:Village|Ghat|Jetty))\b/i)?.[1], 100);
  const start = namedStop || village;
  const district = clean(fort.location?.district, 70);
  const isJetty = !!pin?.isJetty;
  const roadTarget = isJetty || !!start;
  const coords = isJetty || (!start && pin && !pin.isApproximate) ? pin.coords.map(value => value.toFixed(5)).join(', ') : '';
  const label = isJetty ? pin.label : start || clean(fort.name, 100);
  const destination = coords || [label, district, 'Maharashtra'].filter(Boolean).join(', ');
  const query = roadTarget ? { destination, travelmode: 'driving' } : { query: destination };
  const url = 'https://www.google.com/maps/' + (roadTarget ? 'dir/' : 'search/') + '?' + new URLSearchParams({ api: '1', ...query });
  return {
    label, coords, url, roadTarget, namedStop,
    type: isJetty ? 'Departure jetty' : namedStop ? 'Recorded approach' : start ? 'Recorded base village' : 'Fort location',
    boat: isJetty ? clean(pin.jettyNote, 220) : '',
  };
}

export function buildFortFieldGuide(fort, detail, route, routes) {
  const village = clean(fort.location?.baseVillage || detail.baseVillage, 100);
  const access = navigation(fort, route, village);
  const transit = candidates(fort.howToReach, detail.howToReach).map(row => ({
    label: clean(row.mode || row.label, 70), note: clean(row.description || row.desc, 420),
  })).filter(row => row.note).slice(0, 5);
  const sights = candidates(fort.landmarks, detail.landmarks).filter(row => row.name || row.title);
  const landmarks = [...sights.filter(row => row.mustSee), ...sights.filter(row => !row.mustSee)].slice(0, 4).map(row => ({
    label: clean(row.name || row.title, 95), note: clean(row.description || row.desc || row.type, 245),
  }));
  const facilities = Array.isArray(fort.facilities) ? fort.facilities
    : fort.facilities && typeof fort.facilities === 'object' ? Object.entries(fort.facilities).map(([key, row]) => ({
      ...row, label: key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, letter => letter.toUpperCase()),
      detail: row?.condition || row?.quality || row?.capacity || row?.location || row?.detail,
    })) : array(detail.facilities);
  const notes = candidates(fort.safetyAlerts, detail.safetyAlerts);
  return {
    access, village, transit, landmarks,
    routeNote: clean(route?.description || route?.desc, 520),
    routeFacilities: (typeof route?.facilities === 'string' ? [route.facilities] : array(route?.facilities)).map(row => clean(row, 120)).filter(Boolean).slice(0, 5),
    alternatives: routes.filter(row => row !== route).map(row => ({
      label: clean(row.name || row.title, 95), note: [row.difficulty, row.distance, row.duration || row.time].map(value => clean(value, 65)).filter(Boolean).join(' / '),
    })).filter(row => row.label).slice(0, 4),
    facilities: facilities.map(row => ({
      label: clean(row.label, 65), note: [
        typeof row.available === 'boolean' ? (row.available ? 'Listed as available' : 'Listed as unavailable') : '',
        clean(row.detail, 125),
      ].filter(Boolean).join(' / '),
    })).filter(row => row.label && row.note).slice(0, 7),
    safety: notes.map(row => ({ label: clean(row.season, 55), note: clean(row.msg || row.description || row, 250) })).filter(row => row.note).slice(0, 5),
    essentials: candidates(fort.trekEssentials, detail.trekEssentials).map(row => clean(row, 140)).filter(Boolean).slice(0, 5),
    bestTime: clean(fort.bestTimeToVisit || fort.visitInfo?.bestTime, 120),
    nearestCity: clean(fort.location?.nearestCity, 90),
    food: array(detail.food).slice(0, 4).map(row => clean(row.name, 55)).filter(Boolean),
  };
}
