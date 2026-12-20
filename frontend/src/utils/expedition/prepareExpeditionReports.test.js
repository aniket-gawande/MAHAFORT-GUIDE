import { buildExpeditionPayload } from './buildExpeditionPayload';
import { prepareExpeditionReports } from './prepareExpeditionReports';

const now = Date.parse('2026-12-20T06:00:00Z');
const date = '2026-12-21';
const options = { sentinel: true, bahirji: true };
const rajgad = { _id: 'rajgad', name: 'Rajgad Fort', trek: { routes: [{ name: 'Via Gunjavane Village', difficulty: 'Hard' }] } };
const achala = { _id: 'achala', name: 'Achala Fort', trek: { routes: [{ name: 'East trail', difficulty: 'Easy', time: '2 hours round trip' }] } };
const data = buildExpeditionPayload({ days: [{ forts: [rajgad, achala], startTime: '08:00' }],
  startDate: date, groupSize: 4, packed: ['Water'] });

test('uses each itinerary stop and reviewed advisories without inventing an experience level, duration or second start', async () => {
  const get = jest.fn(async url => {
    if (url.includes('/conditions/')) return { data: { alerts: [], checkedAt: new Date(now).toISOString() } };
    const data = url.endsWith('/advisories/rajgad')
      ? [{ level: 'Avoid route', description: 'Fallen rock', affectedSection: 'Gunjavane' }] : [];
    return { at: now, data };
  });
  const result = await prepareExpeditionReports(data, options, { get, online: true, now: () => now });
  const [first, second] = result.forts.map(fort => fort.exportReports[0]);
  expect(first.plan).toMatchObject({ time: '08:00', date, group: 4, experience: '', hours: null, gear: ['Water'] });
  expect(first.result).toMatchObject({ status: 'Avoid route advisory', score: null, gaps: expect.arrayContaining(['Round-trip duration', 'Experience']) });
  expect(first.exportBrief).toContain('Gunjavane Village');
  expect(first.exportBrief).toContain('Fallen rock');
  expect(second.plan).toMatchObject({ hours: 2, time: '' });
  expect(second.result.gaps).toContain('Individual stop start time');
  expect(get.mock.calls.filter(([url]) => url.endsWith('/sentinel/orders'))).toHaveLength(1);
  expect(result.checklist.find(item => item.label === 'Water')).toMatchObject({ packed: true, isMissingFromSentinel: false });
});

test('keeps the export usable offline and when providers fail', async () => {
  const get = jest.fn().mockRejectedValue(new Error('Network blocked'));
  const offline = await prepareExpeditionReports(data, options, { get, online: false, now: () => now });
  expect(get).not.toHaveBeenCalled();
  const result = offline.forts[0].exportReports[0].result;
  expect(result.score).toBeNull();
  expect(result.gaps).toEqual(expect.arrayContaining(['Reviewed advisory feed', 'Official alert lookup', 'Access order register']));
  await expect(prepareExpeditionReports(data, options, { get, online: true, now: () => now })).resolves.toMatchObject({ group: 4 });
});
