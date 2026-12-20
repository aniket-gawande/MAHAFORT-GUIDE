export const weights = {
  Weather: 0.3,
  Terrain: 0.25,
  Experience: 0.2,
  Daylight: 0.15,
  Preparation: 0.1,
};
export const classify = (n) =>
  n <= 30
    ? "Lower estimated risk"
    : n <= 60
      ? "Moderate risk"
      : n <= 80
        ? "High risk"
        : "Severe risk";
const experiences = [
  "First-time trekker",
  "Beginner",
  "Intermediate",
  "Experienced",
];
export { experiences };
export const istDate = (ms) =>
  new Date(ms + 19800000).toISOString().slice(0, 10);
const stamp = (date, time) => Date.parse(date + "T" + time + ":00+05:30");
const clock = (ms) => new Date(ms + 19800000).toISOString().slice(11, 16);
export function assess(plan, fort, routes, weather, reports, now) {
  const route = routes[plan.route];
  const start = stamp(plan.date, plan.time);
  const hours = Number(plan.hours),
    group = Number(plan.group);
  const end = start + hours * 3600000;
  const valid =
    /^\d{4}-\d\d-\d\d$/.test(plan.date) &&
    Number.isFinite(start) &&
    istDate(start) === plan.date &&
    start >= now &&
    hours > 0 &&
    hours <= 24 &&
    Number.isInteger(group) &&
    group >= 1 &&
    group <= 100;
  const experienceIndex = experiences.indexOf(plan.experience);
  const fresh = weather && now - weather.at >= 0 && now - weather.at < 3600000;
  const hourly = fresh && weather.hourly;
  const rows = (hourly?.time || [])
    .map((t, i) => ({ t: Date.parse(t + "+05:30"), i }))
    .filter(({ t }) => t < end && t + 3600000 > start);
  const keys = [
    "precipitation_probability",
    "temperature_2m",
    "wind_speed_10m",
    "precipitation",
    "visibility",
  ];
  const complete =
    valid &&
    rows.length &&
    rows[0].t <= start &&
    rows.at(-1).t + 3600000 >= end &&
    keys.every((k) => rows.every(({ i }) => Number.isFinite(hourly[k]?.[i])));
  const [rain, temp, wind, mm, visibility] = complete
    ? keys.map((k) =>
        Math[k === "visibility" ? "min" : "max"](
          ...rows.map(({ i }) => hourly[k][i]),
        ),
      )
    : [];
  const wx = complete
    ? Math.round(
        Math.min(
          100,
          Math.max(
            rain * 0.65,
            wind * 1.5,
            mm * 12,
            (temp - 28) * 7,
            (2000 - visibility) / 20,
            0,
          ),
        ),
      )
    : null;
  const day = weather?.daily?.time?.indexOf(plan.date);
  const rise = fresh && weather.daily?.sunrise?.[day],
    set = fresh && weather.daily?.sunset?.[day];
  const margin = (Date.parse(set + "+05:30") - end) / 60000 - 45;
  const light =
    valid && rise && Number.isFinite(margin)
      ? start < Date.parse(rise + "+05:30") || margin < 0
        ? 95
        : margin < 60
          ? 65
          : 10
      : null;
  const difficulty = route?.difficulty || "";
  const grade = /hard|difficult|extreme|expert/i.test(difficulty)
    ? 3
    : /moderate|medium/i.test(difficulty)
      ? 2
      : /easy/i.test(difficulty)
        ? 1
        : null;
  const required = [
    "Water",
    "Trek footwear",
    "First aid",
    "Charged phone",
    "Offline route information",
  ];
  if (hours >= 3) required.push("Food");
  if (light === null || light >= 65) required.push("Flashlight");
  if (rain === undefined || rain >= 35) required.push("Rain protection");
  if (hours >= 6) required.push("Power bank");
  const missing = required.filter((x) => !plan.gear.includes(x));
  const active = (reports || []).filter(
    (r) => !r.expiresAt || Date.parse(r.expiresAt) > now,
  );
  const caution = active.some((r) => r.level === "Caution");
  const factors = [
    [
      "Weather",
      wx,
      complete
        ? "Window extremes: " +
          temp +
          " °C, " +
          rain +
          "% rain, " +
          mm +
          " mm/h, wind " +
          wind +
          " km/h, visibility " +
          visibility +
          " m."
        : "Fresh hourly forecast covering the whole trek unavailable.",
      "Open-Meteo",
    ],
    [
      "Terrain",
      grade ? Math.min(100, [0, 20, 55, 85][grade] + (caution ? 15 : 0)) : null,
      (difficulty || "Difficulty unknown") +
        " · " +
        (route?.distance || "Distance unavailable") +
        (caution ? " · reviewed caution" : ""),
      "Project route record",
    ],
    [
      "Experience",
      grade && experienceIndex >= 0
        ? Math.min(
            100,
            Math.max(5, (grade - experienceIndex) * 32),
          )
        : null,
      experienceIndex < 0 ? "Trek experience was not provided." : plan.experience + " on " + (difficulty || "unclassified terrain"),
      "Profile and route",
    ],
    [
      "Daylight",
      light,
      light === null
        ? "Daylight or valid plan unavailable."
        : "Sunrise " +
          rise.slice(11, 16) +
          " · sunset " +
          set.slice(11, 16) +
          " · finish " +
          clock(end) +
          " IST · " +
          Math.floor(margin) +
          " minutes remaining after 45-minute buffer.",
      "Open-Meteo solar times",
    ],
    [
      "Preparation",
      Math.round((100 * missing.length) / required.length),
      missing.length
        ? "Still needed: " + missing.join(", ")
        : "All listed items selected.",
      "Self-reported kit",
    ],
  ].map(([name, value, reason, source]) => ({
    name,
    value,
    reason,
    source,
    points: value === null ? null : value * weights[name],
  }));
  const restriction =
    fort.officialClosure === true ||
    fort.officialClosure?.status === "closed" ||
    (fort.closure?.status === "closed" &&
      (fort.closure.official || fort.closure.source))
      ? "Restricted or closed"
      : active.some((r) => r.authoritative && r.severity === "severe")
        ? "Severe weather warning"
        : active.some((r) => r.level === "Avoid route")
          ? "Avoid route advisory"
          : complete && (wind >= 60 || mm >= 12 || visibility < 250)
            ? "Critical forecast conditions"
            : null;
  const gaps = factors.filter((f) => f.value === null).map((f) => f.name);
  if (!Array.isArray(reports)) gaps.push("Reviewed advisory feed");
  if (!valid) gaps.push("Valid future trek inputs");
  const score =
    restriction || gaps.length
      ? null
      : Math.round(factors.reduce((s, f) => s + f.points, 0));
  return {
    version: "Sentinel 1.0",
    at: now,
    forecastAt: weather?.at,
    sunset: light === null ? null : set.slice(11, 16),
    score,
    status: restriction || (score === null ? "Unknown risk" : classify(score)),
    confidence: gaps.length
      ? "Insufficient data"
      : fort.routeVerification?.status === "verified"
        ? "Medium confidence"
        : "Low confidence",
    factors,
    required,
    missing,
    gaps,
    restriction,
    advisories: active,
  };
}
export function explain(r) {
  return [
    r.status + (r.score === null ? "" : " · " + r.score + "/100"),
    r.confidence,
    ...r.factors
      .slice()
      .sort((a, b) => (b.points ?? -1) - (a.points ?? -1))
      .map((f) => f.name + " — " + f.reason),
    ...r.advisories.map((a) => a.level + " · " + a.description),
    ...r.gaps.map((g) => "Unavailable: " + g),
  ].join("\n");
}
