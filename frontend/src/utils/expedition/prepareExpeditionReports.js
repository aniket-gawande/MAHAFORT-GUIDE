import { assessWithSources, forecastUrl } from '../../sentinel/official';
import { experiences } from '../../sentinel/model';
import { requestSource } from '../../sentinel/useSource';
import { resolveFortDestination } from '../../data/fortCoordinates';
import { fortId } from '../../data/fortCatalogue';
import { assessmentBriefKey, makeSentinelBrief } from './sentinelBrief';
import { filterChecklist } from './filterChecklist';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const recordedGear = data => data.checklist.filter(item => item.packed).map(item => item.label);

function departureForecast(source, plan, now) {
  const departure = Date.parse(plan.date + 'T' + plan.time + ':00+05:30');
  if (!source || !Number.isFinite(departure) || departure < now || now - source.at >= 3600000) return '';
  const hourly = source.data?.hourly;
  const index = hourly?.time?.indexOf(plan.date + 'T' + plan.time.slice(0, 2) + ':00');
  if (!(index >= 0)) return '';
  const readings = [
    [hourly.temperature_2m?.[index], '°C'],
    [hourly.precipitation_probability?.[index], '% rain chance'],
    [hourly.wind_speed_10m?.[index], 'km/h wind'],
  ].filter(([value]) => Number.isFinite(value)).map(([value, label]) => value + ' ' + label);
  return readings.length ? 'Departure-hour forecast only: ' + readings.join(' / ') : '';
}

function stopPlan(fort, day, index, data) {
  const prior = fort.assessment;
  const time = index === 0 ? day.start : '';
  const sameGroup = Number(prior?.plan.group) === data.group;
  const sameSchedule = sameGroup && !!time && prior.plan.date === day.date && prior.plan.time === time;
  return {
    fort: fort.id, route: 0, date: day.date, time, group: data.group,
    hours: sameSchedule && Number(prior.plan.hours) > 0 && Number(prior.plan.hours) <= 24
      ? Number(prior.plan.hours) : fort.assessmentInput.roundTripHours,
    experience: sameGroup && experiences.includes(prior.plan.experience) ? prior.plan.experience : '',
    gear: recordedGear(data),
  };
}

function briefFor(fort, snapshot) {
  if (fort.assessment && fort.brief && assessmentBriefKey({
    ...snapshot, plan: { ...snapshot.plan, route: fort.assessment.plan.route },
  }) === assessmentBriefKey(fort.assessment)) return fort.brief;
  const explanation = makeSentinelBrief(snapshot, fort.id).text;
  return [
    fort.guide?.access && 'Approach: ' + fort.guide.access.label + '.',
    fort.guide?.access.boat || fort.guide?.routeNote,
    snapshot.result.restriction && snapshot.result.advisories[0]?.description && 'Advisory: ' + snapshot.result.advisories[0].description,
    explanation,
  ].filter(Boolean).join('\n');
}

export async function prepareExpeditionReports(data, options, { get = requestSource, online = navigator.onLine, now = Date.now } = {}) {
  if (!options.sentinel && !options.bahirji) return data;
  const fetchSource = async (url, ttl) => {
    if (!online || !url) return null;
    try { return await get(url, ttl); } catch { return null; }
  };
  const accessOrders = fetchSource(API + '/sentinel/orders', 60000);
  const checked = new Map();
  const reportsByFort = new Map();
  const stops = data.days.flatMap(day => day.forts.map((fort, index) => ({ fort, day, index })));
  async function prepare({ fort, day, index }) {
    const { fort: input, route } = fort.assessmentInput;
    const plan = stopPlan(fort, day, index, data);
    const prior = fort.assessment;
    const rehearsal = prior?.simulated && plan.time && plan.date === prior.plan.date && plan.time === prior.plan.time && data.group === Number(prior.plan.group);
    if (rehearsal) return { ...prior, dayNumber: day.number, exportBrief: options.bahirji ? briefFor(fort, prior) : '' };

    const id = fortId(input.apiId || fort.id);
    if (!checked.has(id)) {
      const apiId = encodeURIComponent(id);
      const destination = resolveFortDestination({ ...input, name: fort.name });
      const coords = destination && !destination.isApproximate
        ? { lat: destination.fortCoords[0], lng: destination.fortCoords[1] } : null;
      checked.set(id, Promise.all([
        fetchSource(API + '/safety/advisories/' + apiId, 30000),
        fetchSource(API + '/sentinel/conditions/' + apiId, 180000),
        fetchSource(forecastUrl(coords), 1800000),
      ]));
    }
    const [[advisory, official, forecast], orders] = await Promise.all([checked.get(id), accessOrders]);
    const at = now();
    const reports = Array.isArray(advisory?.data) ? advisory.data : null;
    const conditionAge = at - Date.parse(official?.data?.checkedAt);
    const conditions = Array.isArray(official?.data?.alerts) && conditionAge >= 0 && conditionAge < 360000 ? official.data : null;
    const hasWindow = !!plan.time && !!plan.hours;
    const windowNote = !hasWindow && !!plan.date ? 'Official alerts and access orders were checked for the planned calendar day where available.' : '';
    const weatherIssue = !plan.time ? 'This stop has no individual start time.'
      : !plan.hours ? 'A round-trip duration is needed to check the full forecast window.'
        : !online ? 'Forecast unavailable offline.' : 'A fresh forecast covering the full trek window is unavailable.';
    const result = assessWithSources(plan, { ...input, apiId: id }, route ? [route] : [], {
      weather: forecast?.data ? { ...forecast.data, at: forecast.at } : null,
      reports, conditions, orders: orders?.data, now: at, weatherIssue,
      accessPlan: hasWindow ? plan : { ...plan, time: '00:00', hours: 24 },
    });
    if (!plan.time) result.gaps.push('Individual stop start time');
    if (!plan.hours) result.gaps.push('Round-trip duration');
    const snapshot = {
      plan, result, dayNumber: day.number, routeName: fort.route, windowNote,
      departureForecast: !hasWindow ? departureForecast(forecast, plan, at) : '',
      advisoryAt: reports && advisory.at, officialCheckedAt: conditions?.checkedAt,
      sunset: result.sunset, simulated: false,
    };
    return { ...snapshot, exportBrief: options.bahirji ? briefFor(fort, snapshot) : '' };
  }
  for (let offset = 0; offset < stops.length; offset += 3) {
    const batch = stops.slice(offset, offset + 3);
    const results = await Promise.all(batch.map(prepare));
    batch.forEach(({ fort }, index) => {
      if (!reportsByFort.has(fort.id)) reportsByFort.set(fort.id, []);
      reportsByFort.get(fort.id).push(results[index]);
    });
  }
  const forts = data.forts.map(fort => ({ ...fort, exportReports: reportsByFort.get(fort.id) || [] }));
  const results = forts.flatMap(fort => fort.exportReports.map(report => report.result));
  const checklist = filterChecklist({
    packed: recordedGear(data),
    required: results.flatMap(result => result.required),
    missing: results.flatMap(result => result.missing),
  });
  const mergedChecklist = new Map(data.checklist.map(item => [item.label, item]));
  for (const item of checklist) {
    const previous = mergedChecklist.get(item.label);
    mergedChecklist.set(item.label, previous ? { ...previous, isMissingFromSentinel: item.isMissingFromSentinel } : item);
  }
  return {
    ...data, forts,
    checklist: options.sentinel ? [...mergedChecklist.values()] : data.checklist,
  };
}
