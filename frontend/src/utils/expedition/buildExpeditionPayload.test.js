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
