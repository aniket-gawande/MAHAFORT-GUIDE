import { rankForts, isOfficiallyClosed } from './recommendationEngine';

const base = { city: 'Pune', experience: 'beginner', budget: 3000, groupSize: 2, hours: 10,
  date: '2026-12-20', difficulty: 'Easy', interest: 'maratha', adventure: 'balanced', travelPreference: 'any' };
const fort = (id, difficulty = 'Easy') => ({ _id: id, name: id, difficulty, type: 'Hill Fort',
  description: 'Maratha fort near Pune', location: { district: 'Pune', baseVillage: 'Village', coordinates: { lat: 18.4, lng: 73.8 } },
  trek: { routes: [{ name: 'Main route', startPoint: 'Village', duration: '2 hours', description: 'Marked ascent' }] } });

test('filters closures, avoid-route advisories and missing critical route information', () => {
  const closed = { ...fort('closed'), officialClosure: { status: 'closed', source: 'authority' } };
  const missingRoute = { ...fort('missing'), trek: { routes: [] } };
  const results = rankForts([fort('open'), closed, missingRoute, fort('avoid')], {}, { avoid: [{ level: 'Avoid route' }] }, base);
  expect(results.map(r => r.fort._id)).toEqual(['open']);
  expect(isOfficiallyClosed(closed)).toBe(true);
});

test('shows weighted parts and reduces suitability when cost or experience mismatch grows', () => {
  const easy = rankForts([fort('easy')], {}, {}, base)[0];
  const hard = rankForts([fort('hard', 'Hard')], {}, {}, base)[0];
  const costly = rankForts([fort('easy')], {}, {}, { ...base, budget: 100, groupSize: 20 })[0];
  expect(easy.score).toBeGreaterThan(hard.score);
  expect(costly.components.budget).toBeLessThan(easy.components.budget);
  expect(easy.components.risk).toBeLessThanOrEqual(35);
  expect(easy.limitations).toContain('Official closure status is not independently verified');
});
