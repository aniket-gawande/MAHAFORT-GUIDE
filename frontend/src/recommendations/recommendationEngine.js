export const START_CITIES = {
  Pune: [18.5204, 73.8567], Mumbai: [19.076, 72.8777], Nashik: [19.9975, 73.7898],
  Satara: [17.68, 74.02], Kolhapur: [16.704, 74.243], Nagpur: [21.1458, 79.0882],
  'Chhatrapati Sambhajinagar': [19.8762, 75.3433]
};
export const DISTRICT_CENTRES = {
  Pune: [18.52, 73.86], Raigad: [18.25, 73.18], Satara: [17.68, 74.0],
  Kolhapur: [16.7, 74.24], Sindhudurg: [16.0, 73.46], Nashik: [19.99, 73.79],
  Thane: [19.2, 72.97], Ahmednagar: [19.1, 74.75], Ratnagiri: [17.0, 73.32],
  'Chhatrapati Sambhajinagar': [19.88, 75.34], Aurangabad: [19.88, 75.34],
  Nagpur: [21.15, 79.1], Mumbai: [19.076, 72.878]
};
const clamp = value => Math.max(0, Math.min(1, value));
const difficultyLevel = value => /hard|difficult|extreme/i.test(value || '') ? 3 : /moderate|medium/i.test(value || '') ? 2 : /easy|beginner/i.test(value || '') ? 1 : 0;

export function haversineKm(a, b) {
  const r = 6371, rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
  return Math.round(r * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

export function isOfficiallyClosed(fort) {
  const closure = fort.officialClosure || fort.closure;
  return closure === true || !!(closure?.status === 'closed' && (fort.officialClosure || closure.official === true || !!closure.source));
}

export function meaningfulRoutes(fort, detail) {
  const routes = fort.trek?.routes?.filter(r => (r.name || r.title) && (r.startPoint || r.description || r.desc)) || [];
  if (routes.length) return routes;
  return detail?.trekRoutes?.filter(r => r.title && r.desc) || [];
}

function interestFit(fort, preference) {
  if (!preference || preference === 'any') return 0.7;
  const text = `${fort.name} ${fort.type || ''} ${fort.description || ''} ${fort.historicalSignificance || ''}`.toLowerCase();
  const keywords = {
    maratha: ['maratha', 'shivaji', 'swarajya'],
    architecture: ['architecture', 'gate', 'bastion', 'fortification', 'temple'],
    nature: ['forest', 'valley', 'waterfall', 'mountain', 'sahyadri'],
    naval: ['sea fort', 'naval', 'island', 'coast']
  }[preference] || [];
  return keywords.some(word => text.includes(word)) ? 1 : 0.3;
}

export function rankForts(forts, details, advisoriesByFort, profile) {
  const start = profile.startCoordinates || START_CITIES[profile.city];
  if (!start || !Number.isFinite(Number(start[0])) || !Number.isFinite(Number(start[1]))) return [];
  const ability = { beginner: 1, intermediate: 2, experienced: 3 }[profile.experience] || 1;
  const preferred = difficultyLevel(profile.difficulty) || ability;
  const date = profile.date ? new Date(`${profile.date}T12:00:00`) : new Date();
  const monsoon = [5, 6, 7, 8].includes(date.getMonth());
  return forts.flatMap(fort => {
    const detail = details[fort._id];
    const routes = meaningfulRoutes(fort, detail);
    const diff = difficultyLevel(fort.difficulty || routes[0]?.difficulty);
    const district = fort.location?.district;
    const reports = advisoriesByFort[fort.advisoryId || fort._id] || [];
    if (isOfficiallyClosed(fort) || reports.some(a => a.level === 'Avoid route') || !district || !diff || !routes.length) return [];
    const { lat, lng } = fort.location?.coordinates || {};
    const exact = lat != null && lng != null && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));
    const target = exact ? [Number(lat), Number(lng)] : DISTRICT_CENTRES[district];
    if (!target) return [];
    const straightKm = haversineKm(start, target);
    const roundTripKm = Math.round(straightKm * 2.8); // 1.4x straight-line in each direction; planning proxy only
    const group = Math.max(1, Number(profile.groupSize) || 1);
    const costPerPerson = Math.round((350 + roundTripKm * 3) / 50) * 50;
    const totalCost = costPerPerson * group;
    const budget = Math.max(1, Number(profile.budget) || 1);
    const firstDuration = parseFloat(String(routes[0].duration || routes[0].time || '')) || 3;
    const roughHours = firstDuration + roundTripKm / 40;
    const available = Math.max(1, Number(profile.hours) || 1);
    const cautious = reports.some(a => a.level === 'Caution');
    let riskFit = 1 - Math.max(0, diff - ability) * 0.4 - (monsoon && diff >= 2 ? 0.3 : 0) - (cautious ? 0.25 : 0);
    if (profile.adventure === 'relaxed' && diff === 3) riskFit -= 0.2;
    if (group > 12 && diff === 3) riskFit -= 0.1;
    riskFit = clamp(riskFit);
    const experienceFit = clamp(1 - Math.abs(diff - preferred) * 0.32 - (profile.adventure === 'challenging' && diff === 1 ? 0.15 : 0));
    const budgetFit = clamp(totalCost <= budget ? 1 : 1 - (totalCost - budget) / budget);
    let distanceFit = clamp(roughHours <= available ? 1 : available / roughHours);
    if (profile.travelPreference === 'short' && roundTripKm > 150) distanceFit *= 0.65;
    if (profile.travelPreference === 'sea' && !/sea/i.test(fort.type || '')) distanceFit *= 0.5;
    if (profile.travelPreference === 'hill' && /sea/i.test(fort.type || '')) distanceFit *= 0.5;
    const interest = interestFit(fort, profile.interest);
    const weighted = riskFit * 35 + experienceFit * 25 + budgetFit * 15 + distanceFit * 15 + interest * 10;
    const hasOfficialStatus = !!fort.officialClosure || !!fort.closure?.source;
    const score = Math.min(hasOfficialStatus && exact && fort.location?.baseVillage ? 89 : 74, Math.round(weighted));
    const reasons = [
      `${fort.difficulty || routes[0]?.difficulty} route information matches ${profile.experience} experience at ${Math.round(experienceFit * 100)}%`,
      totalCost <= budget ? `Indicative group cost is within your ₹${budget} budget` : `Indicative group cost exceeds your ₹${budget} budget`,
      `${roundTripKm} km round-trip planning proxy from ${profile.city || 'your location'}`
    ];
    if (interest >= 1) reasons.push('Matches your historical or landscape interest');
    if (cautious) reasons.push('A reviewed community caution is active');
    const limitations = ['Official closure status is not independently verified', 'Distance is a straight-line planning proxy, not road routing', 'Costs are model estimates, not quotes'];
    if (!exact) limitations.push('Distance uses district centre because fort coordinates are missing');
    if (!fort.location?.baseVillage) limitations.push('Base village is not recorded');
    if (monsoon) limitations.push('Monsoon conditions can change rapidly');
    return [{ fort, score, totalCost, distanceKm: roundTripKm, difficulty: fort.difficulty || routes[0]?.difficulty, reports, reasons, limitations,
      components: { risk: Math.round(riskFit * 35), experience: Math.round(experienceFit * 25), budget: Math.round(budgetFit * 15), distance: Math.round(distanceFit * 15), interest: Math.round(interest * 10) } }];
  }).sort((a, b) => b.score - a.score || a.fort.name.localeCompare(b.fort.name));
}
