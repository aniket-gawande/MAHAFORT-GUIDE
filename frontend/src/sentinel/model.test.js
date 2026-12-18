import { assess, classify, explain } from "./model";
const now = Date.parse("2026-12-14T12:00:00Z");
const p = {
  date: "2026-12-15",
  time: "08:00",
  hours: 2,
  group: 2,
  gear: [],
  experience: "Beginner",
  route: 0,
};
const routes = [
  { name: "A", difficulty: "Easy" },
  { name: "B", difficulty: "Hard" },
];
const hourly = {
  time: Array.from(
    { length: 24 },
    (_, i) => p.date + "T" + String(i).padStart(2, "0") + ":00",
  ),
};
for (const [k, v] of Object.entries({
  temperature_2m: 23,
  precipitation: 0,
  precipitation_probability: 5,
  wind_speed_10m: 5,
  visibility: 8000,
}))
  hourly[k] = Array(24).fill(v);
const w = {
  at: now,
  hourly,
  daily: {
    time: [p.date],
    sunrise: [p.date + "T06:45"],
    sunset: [p.date + "T18:00"],
  },
};
const run = (patch = {}, weather = w, reports = [], fort = {}) =>
  assess({ ...p, ...patch }, fort, routes, weather, reports, now);
test("weighted result and classifications are reproducible", () => {
  const a = run();
  expect(a).toEqual(run());
  expect(a.score).toBe(Math.round(a.factors.reduce((s, f) => s + f.points, 0)));
  expect([30, 31, 60, 61, 80, 81].map(classify)).toEqual([
    "Lower estimated risk",
    "Moderate risk",
    "Moderate risk",
    "High risk",
    "High risk",
    "Severe risk",
  ]);
});
test("route, kit, weather, experience and daylight drive differences", () => {
  const a = run();
  expect(run({ route: 1 }).score).toBeGreaterThan(a.score);
  expect(run({ route: 1, experience: "Experienced" }).score).toBeLessThan(
    run({ route: 1 }).score,
  );
  expect(run({ gear: a.required }).score).toBeLessThan(a.score);
  expect(run({ time: "17:00" }).score).toBeGreaterThan(a.score);
  expect(
    run({}, { ...w, hourly: { ...hourly, wind_speed_10m: Array(24).fill(45) } })
      .score,
  ).toBeGreaterThan(a.score);
});
test("missing or stale sources, invalid dates, and unavailable routes withhold totals", () => {
  for (const a of [
    run({}, null),
    run({}, { ...w, at: now - 3600000 }),
    run({ date: "2026-12-01" }),
    run({ hours: -1 }),
    run({ route: 9 }),
    run({}, w, null),
  ])
    expect(a.status).toBe("Unknown risk");
});
test("closures and warnings override incomplete data and equipment improvements", () => {
  const reports = [
    { level: "Avoid route", description: "Published obstruction" },
  ];
  expect(run({}, null, reports, { officialClosure: true }).status).toBe(
    "Restricted or closed",
  );
  expect(run({ gear: run().required }, w, reports).score).toBeNull();
  expect(run({}, w, [{ authoritative: true, severity: "severe" }]).status).toBe(
    "Severe weather warning",
  );
  const restored = JSON.parse(JSON.stringify(run({}, w, reports)));
  expect(explain(restored)).toContain("Published obstruction");
  expect(explain(restored)).toContain(restored.status);
});
