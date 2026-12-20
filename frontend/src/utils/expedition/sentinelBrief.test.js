import { addSentinelBriefReply, makeSentinelBrief, matchSentinelBrief } from './sentinelBrief';
import { buildExpeditionPayload } from './buildExpeditionPayload';

const snapshot = {
  simulated: true,
  plan: { fort: 'sinhagad', route: 0, date: '2026-12-20', time: '08:00', hours: 4, group: 2, experience: 'Beginner', gear: [] },
  result: {
    status: 'Unknown risk', score: null, confidence: 'Insufficient data',
    factors: [{ name: 'Daylight', value: null, reason: 'Daylight unavailable.' }],
    gaps: ['Daylight'], advisories: [],
  },
};

test('only replies for the matching assessment become part of the exported brief', () => {
  const brief = makeSentinelBrief(snapshot, 'sinhagad');
  expect(addSentinelBriefReply(brief, { key: 'different', topic: 'Daylight', text: 'Different route' })).toBe(brief);
  const updated = addSentinelBriefReply(brief, { key: brief.key, topic: 'Confidence', text: 'Local confirmation needed.' });
  expect(matchSentinelBrief(updated, { ...snapshot, plan: { ...snapshot.plan, route: 2 } })).toBeNull();
  expect(matchSentinelBrief(updated, { ...snapshot, simulated: false })).toBeNull();
  const matched = matchSentinelBrief(updated, { ...snapshot, result: { ...snapshot.result, at: Date.now() } });
  const data = buildExpeditionPayload({
    forts: [{ _id: 'sinhagad', name: 'Sinhagad' }, { _id: 'tung', name: 'Tung' }],
    assessment: snapshot, brief: matched,
  });
  expect(data.forts[0].brief).toContain('Rehearsal / simulated data');
  expect(data.forts[0].brief).toContain('Confidence: Local confirmation needed.');
  expect(data.forts[1].brief).toBe('');
});
