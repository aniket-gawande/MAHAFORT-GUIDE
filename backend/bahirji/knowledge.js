const fs = require("node:fs"),
  path = require("node:path");
const dir = path.resolve(__dirname, "../data/forts");
const pages = [
  [
    "Sentinel",
    "/sentinel",
    "Assess trek risk, compare starting times, inspect weather, daylight, missing equipment and official advisories. Save or compare assessments.",
  ],
  [
    "Trip planner",
    "/trip-planner",
    "Select forts, arrange days and group size, estimate budget and export an itinerary.",
  ],
  [
    "Offline packs",
    "/offline",
    "Download a trek pack from the fort safety desk before disconnecting. Open, refresh or delete downloaded packs in Offline.",
  ],
  [
    "Fort explorer",
    "/forts",
    "Search forts by district and difficulty. Open personalized recommendations to compare destinations.",
  ],
];
const aliases = {
  past: "history",
  historical: "history",
  heritage: "history",
  king: "history",
  battle: "history",
  built: "history",
  trail: "trek",
  route: "trek",
  hike: "trek",
  climb: "trek",
  toilets: "facilities",
  restroom: "facilities",
  stay: "accommodation",
  hotel: "accommodation",
  cost: "budget",
  price: "budget",
  monument: "landmarks",
  architecture: "landmarks",
  village: "location",
  altitude: "location",
  elevation: "location",
};
const words = (s) =>
  (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(
    (t) =>
      t.length > 1 &&
      ![
        "the",
        "for",
        "about",
        "what",
        "tell",
        "does",
        "fort",
        "and",
        "how",
        "was",
        "can",
        "you",
        "are",
      ].includes(t),
  );
function vector(s) {
  const v = new Map();
  for (const t of words(s)) {
    v.set(t, (v.get(t) || 0) + 1);
    if (aliases[t]) v.set(aliases[t], (v.get(aliases[t]) || 0) + 2);
  }
  return v;
}
function flatten(x) {
  if (x == null) return "";
  if (typeof x !== "object") return String(x);
  return Object.entries(x)
    .map(([k, v]) => (/^\d+$/.test(k) ? "" : k + " ") + flatten(v))
    .join(". ");
}
const docs = new Map(),
  postings = new Map(),
  files = new Map();
let checked = 0,
  latent = () => new Map();
function add(d) {
  d.v = vector(d.category + " " + d.category + " " + d.text);
  d.norm = Math.sqrt([...d.v.values()].reduce((s, x) => s + x * x, 0));
  docs.set(d.key, d);
  for (const t of d.v.keys()) {
    if (!postings.has(t)) postings.set(t, new Set());
    postings.get(t).add(d.key);
  }
}
function refresh() {
  if (Date.now() - checked < 30000) return;
  checked = Date.now();
  let changed = false;
  const names = new Set(fs.readdirSync(dir).filter((f) => f.endsWith(".json")));
  for (const [file, old] of files)
    if (
      !names.has(file) ||
      fs.statSync(path.join(dir, file)).mtimeMs !== old.at
    ) {
      changed = true;
      for (const k of old.keys) {
        for (const t of docs.get(k).v.keys()) postings.get(t).delete(k);
        docs.delete(k);
      }
      files.delete(file);
    }
  for (const file of names) {
    if (files.has(file)) continue;
    changed = true;
    const full = path.join(dir, file),
      at = fs.statSync(full).mtimeMs,
      f = JSON.parse(fs.readFileSync(full, "utf8")),
      id = file.slice(0, -5),
      keys = [];
    for (const category of [
      "description",
      "history",
      "location",
      "trek",
      "landmarks",
      "facilities",
      "food",
      "visitInfo",
      "accessibility",
      "accommodation",
      "budget",
    ]) {
      const content = flatten(f[category]);
      for (let i = 0; i < content.length; i += 700) {
        const key = id + "/" + category + "/" + i;
        keys.push(key);
        add({
          key,
          id,
          title: f.name,
          category,
          text: content.slice(i, i + 760),
          at,
          url: "/forts/" + encodeURIComponent(id),
        });
      }
    }
    files.set(file, { at, keys, id, name: f.name });
  }
  if (changed) latent = require("./latent").build(docs, postings);
}
for (const [title, url, text] of pages)
  add({ key: url, title, category: "Application help", text, url });
function matches(q) {
  refresh();
  const compact = q.toLowerCase().replace(/[^a-z0-9]/g, "");
  return [...files.values()].filter((f) =>
    compact.includes(f.id.replace(/[^a-z0-9]/g, "")),
  );
}
function search(q, ids = []) {
  refresh();
  const query = vector(q),
    scores = new Map();
  for (const [term, n] of query) {
    const posting = postings.get(term);
    if (!posting) continue;
    const rarity = Math.log(1 + docs.size / (1 + posting.size));
    for (const key of posting) {
      const d = docs.get(key);
      if (ids.length && !ids.includes(d.id)) continue;
      scores.set(
        key,
        (scores.get(key) || 0) + (n * d.v.get(term) * rarity) / d.norm,
      );
    }
  }
  for (const [key, similarity] of latent(query)) {
    if (!ids.length || ids.includes(docs.get(key).id))
      scores.set(key, (scores.get(key) || 0) + similarity * 0.16);
  }
  const ranked = [...scores]
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => docs.get(k));
  for (const id of ids)
    if (!ranked.some((d) => d.id === id)) {
      const d = docs.get(id + "/description/0");
      if (d) ranked.push(d);
    }
  const unique = new Set();
  return ranked
    .filter((d) => {
      if (unique.has(d.text)) return false;
      unique.add(d.text);
      return true;
    })
    .slice(0, 5)
    .map(({ key, title, category, text, url, at }) => ({
      key,
      title,
      category,
      text,
      url,
      at,
    }));
}
module.exports = { matches, search, pages };
