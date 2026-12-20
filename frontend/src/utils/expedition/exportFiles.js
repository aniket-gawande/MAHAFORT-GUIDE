import { money } from './buildExpeditionPayload';

export function downloadFile(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function dossierFilename(data, theme, extension = 'pdf') {
  const slug = String(data.forts.length === 1 ? data.forts[0].id : 'expedition').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  return `MahaFort_${slug}_${data.date || data.generatedAt.slice(0, 10)}${extension === 'pdf' ? '_' + theme : ''}.${extension}`;
}

export function expeditionText(data, options) {
  const lines = [
    data.title, `${data.code} / ${data.date || 'Date not selected'} / Group of ${data.group}`, '',
    ...data.days.flatMap(day => [`Day ${day.number} / ${day.date || 'Date not selected'} / Start ${day.start || 'not set'}`,
      ...day.forts.map(fort => [fort.name, fort.route, fort.distance, fort.duration].filter(Boolean).join(' / ')),
      ...(day.sunset ? [`${day.simulatedSunset ? 'Simulated' : 'Forecast'} sunset ${day.sunset} IST`] : []), day.notes, '']),
    ...data.forts.flatMap(fort => {
      const { access, transit, routeNote, routeFacilities, alternatives, facilities, safety, essentials, landmarks, food, bestTime, nearestCity } = fort.guide;
      const rows = values => values.map(({ label, note }) => [label, note].filter(Boolean).join(' - '));
      return [
        fort.name, access.type + ': ' + access.label, access.coords && 'Coordinates: ' + access.coords,
        access.url, access.boat, nearestCity && 'Nearby city: ' + nearestCity,
        ...rows(transit), 'Visiting hours: ' + (fort.hours || 'Check locally') + ' / Entry: ' + fort.entry,
        bestTime && 'Catalogue visiting season: ' + bestTime, routeNote, ...routeFacilities,
        ...(alternatives.length ? ['Other recorded routes', ...rows(alternatives)] : []),
        ...(facilities.length || essentials.length ? ['Facilities and supplies', ...rows(facilities), ...essentials] : []),
        ...(food.length ? ['Local food noted in the guide: ' + food.join(', ')] : []),
        ...(safety.length ? ['Catalogue safety notes', ...rows(safety)] : []),
        fort.history, ...rows(landmarks), '',
      ];
    }),
    ...(options.sentinel ? data.forts.flatMap(({ name, exportReports = [] }) => exportReports.flatMap(assessment => [
      `${name} Sentinel / Day ${assessment.dayNumber}: ${assessment.simulated ? 'Rehearsal / simulated data / ' : ''}${assessment.result.status}`,
      [assessment.plan.date, assessment.plan.time && assessment.plan.time + ' IST', assessment.routeName].filter(Boolean).join(' / '),
      'Risk score: ' + (assessment.result.score ?? 'Unavailable'),
      ...assessment.result.factors.map(factor => factor.name + ': ' + factor.reason),
      ...assessment.result.gaps.map(gap => 'Unavailable: ' + gap),
      assessment.departureForecast,
      assessment.windowNote,
      ...(assessment.result.advisories || []).map(advisory => [advisory.level, advisory.affectedSection, advisory.description].filter(Boolean).join(' / ')),
      assessment.advisoryAt ? 'Community advisories checked: ' + new Date(assessment.advisoryAt).toISOString() : '', '',
    ])) : []),
    ...(options.budget ? ['Estimated budget',
      ...data.budget.lines.map(line => `${line.label}: ${money(line.perPerson)} x ${line.days} days x ${data.group} = ${money(line.total)}`),
      `Per person ${money(data.budget.perPerson)} / Group total ${money(data.budget.total)}`,
      ...(data.budget.unknownFees.length ? ['Unconfirmed entry fees excluded for ' + data.budget.unknownFees.join(', ')] : []), ''] : []),
    ...(options.checklist ? ['Packing checklist', ...data.checklist.map(item => (item.packed ? '[x] ' : '[ ] ') + item.label + (item.isMissingFromSentinel ? ' (Required by Sentinel)' : '')), ''] : []),
    ...(options.bahirji ? data.forts.flatMap(fort => (fort.exportReports || []).filter(report => report.exportBrief)
      .map(report => fort.name + ' / Bahirji brief / Day ' + report.dayNumber + '\n' + report.exportBrief)) : []),
    'India emergency response: 112', 'Confirm current trail access and weather. Allow daylight for the return and carry out all waste.',
  ];
  return new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
}
