const fs = require("node:fs"),
  path = require("node:path");
const dir = path.join(__dirname, "../data/forts");
async function propose(text, ids) {
  const { rankForts, START_CITIES } =
    await import("../../frontend/src/recommendations/recommendationEngine.js");
  const city = Object.keys(START_CITIES).find((c) =>
    text.toLowerCase().includes(c.toLowerCase()),
  );
  if (!city)
    return {
      message:
        "Which starting city should I use for the travel estimate? For example, Pune or Mumbai.",
    };
  const words = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
  const n = text
    .match(
      /\b(\d+|one|two|three|four|five|six)\s+(?:people|beginners?|trekkers?|friends|of us)/i,
    )?.[1]
    ?.toLowerCase();
  const group = Number(n) || words[n] || 1;
  const money = text.match(/(?:₹|rs\.?|inr|budget of)\s*([\d,]+)/i);
  const budget = money
    ? Number(money[1].replace(/,/g, "")) *
      (/each|per person/i.test(text) ? group : 1)
    : 3000;
  const dayNames = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  const date = new Date(Date.now() + 19800000);
  const weekday = dayNames.findIndex((d) => text.toLowerCase().includes(d));
  date.setUTCDate(
    date.getUTCDate() +
      (weekday < 0 ? 1 : (weekday - date.getUTCDay() + 7) % 7 || 7),
  );
  const iso = date.toISOString().slice(0, 10),
    start = Date.parse(iso + "T00:00:00+05:30");
  const orders = require("../routes/sentinel").readAccessOrders();
  const reports = require("../routes/safetyRoutes").publishedForPlanning();
  const forts = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => ({
      ...JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")),
      _id: f.slice(0, -5),
    }))
    .filter(
      (f) =>
        (!ids.length || ids.includes(f._id)) &&
        !orders.some(
          (o) =>
            o.fortId === f._id &&
            Date.parse(o.effectiveAt) < start + 86400000 &&
            Date.parse(o.expiresAt) > start,
        ),
    );
  const experience = /experienced/i.test(text)
    ? "experienced"
    : /intermediate/i.test(text)
      ? "intermediate"
      : "beginner";
  const ranked = rankForts(forts, {}, reports, {
    city,
    experience,
    budget,
    groupSize: group,
    hours: 10,
    date: iso,
    interest: /histor/i.test(text) ? "maratha" : "any",
  });
  const r = ranked.find((r) => r.totalCost <= budget);
  if (!r)
    return {
      message:
        "No documented candidate met this budget and the available route and advisory checks.",
    };
  return {
    message:
      "Draft day trek from " +
      city +
      " · " +
      iso +
      " · " +
      group +
      " traveller(s) · " +
      experience +
      " · budget ₹" +
      budget +
      (money ? "" : " (default)") +
      "\n" +
      r.fort.name +
      " · " +
      r.difficulty +
      " · estimated group cost ₹" +
      r.totalCost +
      "\n" +
      r.reasons.join("\n") +
      "\nConfirm the weather and daylight window in Sentinel before departure.",
    id: r.fort._id,
    group,
    date: iso,
  };
}
module.exports = { propose };
