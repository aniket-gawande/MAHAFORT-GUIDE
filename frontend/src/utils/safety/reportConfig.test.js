import { fortSections, generalSection, reportPayload } from './reportConfig';

const date = '2026-12-18T11:30:00.000Z';
const now = Date.parse('2026-12-19T12:00:00.000Z');
const draft = {
  kind: 'Slippery / wet rock', description: '  Wet steps near the entrance.  ',
  affectedSection: 'East gate', observedOn: date, severity: 'Caution', stillActive: false,
};

test('uses recorded routes, landmarks and base village with a no-data fallback', () => {
  expect(fortSections({})).toEqual([generalSection]);
  expect(fortSections({
    trek: { routes: [{ name: ' East gate ' }] }, landmarks: [{ name: 'Cistern' }],
    location: { baseVillage: 'Base' },
  }, { trekRoutes: [{ title: 'East gate' }, { title: 'Main trail' }] }))
    .toEqual([generalSection, 'East gate', 'Main trail', 'Cistern', 'Base']);
});

test('maps hazard observations and trims notes without losing inactive status', () => {
  expect(reportPayload('rajgad', 'hazard', draft, null, 'abc', now)).toEqual({
    fortId: 'rajgad', submissionType: 'hazard', kind: draft.kind, description: 'Wet steps near the entrance.',
    affectedSection: 'East gate', observedAt: date, severity: 'Caution', stillActive: false,
    photo: null, clientReportId: 'abc',
  });
});

test('maps updates and general feedback without including irrelevant hazard fields', () => {
  const update = reportPayload('rajgad', 'update', { ...draft, kind: 'Water available' }, null, 'abc', now);
  expect(update.observedAt).toBe(date);
  expect(update).not.toHaveProperty('severity');
  expect(update).not.toHaveProperty('stillActive');
  const feedback = reportPayload('rajgad', 'feedback', { ...draft, kind: 'Incorrect fort info', affectedSection: 'History' }, null, 'abc', now);
  expect(feedback.affectedSection).toBe('History');
  expect(feedback).not.toHaveProperty('observedAt');
});

test('rejects short notes, future observation times and categories from another tab', () => {
  expect(() => reportPayload('rajgad', 'hazard', { ...draft, description: 'Short' }, null, 'abc', now)).toThrow(/15 to 600/);
  expect(() => reportPayload('rajgad', 'hazard', draft, null, 'abc', Date.parse(date) - 300000)).toThrow(/in the past/);
  expect(() => reportPayload('rajgad', 'feedback', draft, null, 'abc', now)).toThrow(/category/);
});
