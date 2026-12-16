import { assessPlanningRisk } from './safetyRisk';

test('raises planning risk for rain, difficulty and reviewed avoid-route advisories', () => {
  expect(assessPlanningRisk('Easy', 'experienced', false, [])).toBe('Lower');
  expect(assessPlanningRisk('Moderate', 'beginner', false, [])).toBe('Elevated');
  expect(assessPlanningRisk('Hard', 'beginner', true, [])).toBe('High');
  expect(assessPlanningRisk('Easy', 'experienced', false, [{ level: 'Avoid route' }])).toBe('High');
  expect(assessPlanningRisk('Easy', 'beginner', false, [{ level: 'Avoid route' }])).toBe('High');
});
