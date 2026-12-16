export function assessPlanningRisk(difficulty, experience, rain, advisories) {
  const points = (/hard|difficult/i.test(difficulty || '') ? 2 : /moderate/i.test(difficulty || '') ? 1 : 0) +
    (experience === 'beginner' ? 1 : 0) + (rain ? 2 : 0) +
    (advisories.some(a => a.level === 'Avoid route') ? 4 : advisories.length ? 1 : 0);
  return points >= 4 ? 'High' : points >= 2 ? 'Elevated' : 'Lower';
}
