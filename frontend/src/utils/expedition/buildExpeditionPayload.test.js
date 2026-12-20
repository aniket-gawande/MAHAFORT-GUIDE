import { buildExpeditionPayload, calculateBudget } from './buildExpeditionPayload';
import { filterChecklist } from './filterChecklist';

const free = { _id: 'sample', name: 'Sample Fort', entryFee: 'Free', difficulty: 'Easy' };

test('entry fees follow the fort and budget arithmetic reconciles across days and trekkers', () => {
  const paid = { _id: 'paid', name: 'Paid Fort', entryFee: '₹40 per person' };
  const unknown = { _id: 'unknown', name: 'Unknown Fort' };
  const budget = calculateBudget([{ forts: [free, paid, paid] }, { forts: [paid, unknown] }], 12);
  expect(budget.lines.filter(row => row.id === 'entry')).toEqual([
    { id: 'entry', label: 'Entry: Paid Fort', perPerson: 40, days: 2, total: 960 },
  ]);
  expect(budget.unknownFees).toEqual(['Unknown Fort']);
  expect(budget.lines.reduce((sum, row) => sum + row.total, 0)).toEqual(budget.total);
  expect(budget.perPerson * 12).toEqual(budget.total);
  expect(calculateBudget([{ forts: [free] }], 2).lines.some(row => row.id === 'entry')).toBe(false);
});

test('zero distance stays unknown and a selected route and rehearsal survive the handoff', () => {
  const fort = { ...free, distance: '0 km', trek: { routes: [{ name: 'First trail', distance: '0 km' }, { name: 'Second trail', distance: '4.5 km' }] } };
  expect(buildExpeditionPayload({ forts: [fort] }).forts[0].distance).toBe('Distance unavailable');
  const assessment = {
    simulated: true, routeName: 'Second trail', sunset: '18:30',
    plan: { fort: 'sample', route: 1, date: '2026-12-20', time: '08:00', hours: 4, gear: [] },
    result: { status: 'Unknown risk', score: null, missing: ['First aid kit'], required: ['First aid'] },
  };
  const data = buildExpeditionPayload({ forts: [fort], days: [{ forts: [fort], startTime: '08:00' }], startDate: '2026-12-20', assessment, season: 'winter' });
  expect(data.forts[0]).toMatchObject({ distance: '4.5 km', route: 'Second trail', assessment: { simulated: true, result: { score: null } } });
  expect(data.days[0]).toMatchObject({ sunset: '18:30', simulatedSunset: true });
  expect(data.checklist.filter(item => item.isMissingFromSentinel)).toMatchObject([{ label: 'First aid' }]);
});

test('gear changes with season, difficulty, duration and overnight travel', () => {
  const labels = options => filterChecklist(options).map(item => item.label);
  expect(labels({ season: 'winter', difficulty: 'Moderate', durationHours: 4 })).toContain('Warm layer');
  expect(labels({ season: 'winter', difficulty: 'Moderate', durationHours: 4 })).not.toContain('Rain protection');
  expect(labels({ season: 'winter', difficulty: 'Moderate', durationHours: 4 })).not.toContain('Flashlight');
  expect(labels({ season: 'monsoon', difficulty: 'Very Difficult', overnight: true })).toEqual(expect.arrayContaining([
    'Rain protection', 'Waterproof dry bag', 'Gloves', 'Flashlight', 'Sleeping bag',
  ]));
  expect(labels({ season: 'summer' })).toEqual(expect.arrayContaining(['Cap', 'Extra electrolytes']));
  expect(filterChecklist({ packed: ['first aid kit'] }).find(item => item.label === 'First aid').packed).toBe(true);
});

test('structured visitor rates take precedence over a fallback label without assuming an overnight stay', () => {
  const fort = { ...free, visitInfo: { entryFee: { indian: 20, foreigner: 100 } } };
  const data = buildExpeditionPayload({ forts: [fort], days: [{ forts: [fort] }, { forts: [fort] }] });
  expect(data.forts[0].entry).toMatch(/Indian visitors.*20.*International visitors.*100/);
  expect(data.budget.unknownFees).toEqual([fort.name]);
  expect(data.checklist.some(item => item.label === 'Sleeping bag')).toBe(false);
});

test('prints the selected route approach and carries written directions and fort details', () => {
  const fort = { ...free, location: { district: 'Pune' }, trek: { routes: [
    { name: 'Via First Village', startPoint: 'First Village' },
    { name: 'Via Second Village', startPoint: 'Second Village', description: 'Pass the east gate.' },
  ] } };
  const assessment = { routeName: 'Via Second Village', plan: { fort: fort._id, route: 0 }, result: {} };
  const details = { [fort._id]: {
    howToReach: [{ mode: 'By Bus', desc: 'Change buses at the town depot.' }],
    facilities: [{ label: 'Toilets', available: false }],
    landmarks: [{ title: 'East gate', desc: 'Main stone gateway.' }],
  } };
  const { guide } = buildExpeditionPayload({ forts: [fort], assessment, details }).forts[0];
  const url = new URL(guide.access.url);
  expect(url.pathname).toBe('/maps/dir/');
  expect(url.searchParams.get('destination')).toBe('Second Village, Pune, Maharashtra');
  expect(url.searchParams.get('origin')).toBeNull();
  expect(guide.routeNote).toBe('Pass the east gate.');
  expect(guide.transit[0].note).toBe('Change buses at the town depot.');
  expect(guide.facilities[0].note).toBe('Listed as unavailable');
  expect(guide.landmarks[0].label).toBe('East gate');
});

test('links island approaches to the jetty and uses map search for an unknown trailhead', () => {
  const seaFort = { _id: 'murud_janjira', name: 'Murud Janjira Fort', location: { district: 'Raigad' } };
  const unknown = { ...free, location: { district: 'Pune' } };
  const { forts: [sea, land] } = buildExpeditionPayload({ forts: [seaFort, unknown] });
  const destination = new URL(sea.guide.access.url).searchParams.get('destination');
  expect(destination).toBe('18.29480, 72.96180');
  expect(sea.guide.access.boat).toMatch(/boat ferry/);
  expect(new URL(land.guide.access.url).pathname).toBe('/maps/search/');
  expect(land.guide.access.coords).toBe('');
});
