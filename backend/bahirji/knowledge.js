const fs = require("node:fs"),
  path = require("node:path");
const dir = path.resolve(__dirname, "../data/forts");
// A backend-only deployment can still identify and answer questions about
// Rajgad and Raigad using the catalogue excerpts bundled with this service.
const frontendCatalogue = path.resolve(__dirname, "../../frontend/src/data/fortDetailedData.js");
const fortDetailedData = fs.existsSync(frontendCatalogue)
  ? require(frontendCatalogue).fortDetailedData
  : require("./catalogue-fallback.json");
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
const catalogue = new Map();
const canonicalId = id => id === "janjira" ? "murud_janjira" : id;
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
function catalogueName(id) {
  if (id === "murud_janjira") return "Murud-Janjira Fort";
  return id.split(/[-_]/).map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ") + " Fort";
}

for (const [rawId, record] of Object.entries(fortDetailedData)) {
  const id = canonicalId(rawId);
  const title = catalogueName(id);
  const url = "/forts/" + encodeURIComponent(id);
  catalogue.set(id, { id, name: title, record, url });
  for (const [category, values] of [
    ["description", [record.introduction]],
    ["history", record.timeline || []],
    ["trek", record.trekRoutes || []],
    ["landmarks", record.landmarks || []],
  ]) {
    values.forEach((value, index) => {
      const text = flatten(value).replace(/\s+/g, " ").trim().slice(0, 760);
      if (text) add({ key: "catalogue/" + id + "/" + category + "/" + index, id, title, category, text, url });
    });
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
    files.set(file, { at, keys, id, name: f.name, record: f });
  }
  if (changed) latent = require("./latent").build(docs, postings);
}
for (const [title, url, text] of pages)
  add({ key: url, title, category: "Application help", text, url });
const nameTokens = text => text.toLowerCase().normalize("NFC").match(/[\p{L}\p{M}\p{N}]+/gu) || [];
const localAliases = { rajgad: ["राजगड", "raj gad"], raigad: ["रायगड", "rai gad"], murud_janjira: ["janjira", "murud janjira"] };

function matches(q) {
  refresh();
  const tokens = nameTokens(q);
  const entries = new Map([...catalogue, ...[...files.values()].map(fort => [fort.id, fort])]);
  const hits = [];
  for (const fort of entries.values()) {
    const names = [fort.id, fort.name.replace(/\s+fort\b/gi, ""), ...(localAliases[fort.id] || [])];
    for (const alias of names.map(nameTokens)) {
      if (!alias.length) continue;
      const start = tokens.findIndex((_, index) => alias.every((word, offset) => tokens[index + offset] === word));
      if (start >= 0) hits.push({ fort, start, length: alias.length });
    }
  }
  const selected = [];
  for (const hit of hits.sort((a, b) => a.start - b.start || b.length - a.length)) {
    if (!selected.some(row => row.fort.id === hit.fort.id || hit.start < row.start + row.length)) selected.push(hit);
  }
  return selected.map(hit => ({ id: hit.fort.id, name: hit.fort.name }));
}
function fortRecord(id) {
  refresh();
  const local = [...files.values()].find(fort => fort.id === id);
  return local?.record || (catalogue.has(id) ? { name: catalogue.get(id).name } : null);
}
function routeRecords(id) {
  const fort = fortRecord(id);
  const server = (fort?.trek?.routes || []).filter(route => route.name && route.description);
  const project = catalogue.get(id);
  const routes = server.length ? server : project?.record.trekRoutes || [];
  return routes.map((route, index) => ({
    name: route.name || route.title, difficulty: route.difficulty, distance: route.distance,
    duration: route.duration || route.time, description: route.description || route.desc,
    source: server.length
      ? docs.get(id + "/trek/0")
      : docs.get("catalogue/" + id + "/trek/" + index),
  })).filter(route => route.name && route.description);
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
  const topic=/history|historic|battle|??????/i.test(q)?'history':/landmark|temple|gate/i.test(q)?'landmarks':/trail|ascent|route/i.test(q)?'trek':null;
  if(topic)for(const [key,score] of scores){
    if(docs.get(key).category===topic)scores.set(key,score*1.25);
  }
  const ranked = [...scores]
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => docs.get(k));
  for (const id of ids)
    if (!ranked.some((d) => d.id === id)) {
      const d = docs.get(id + "/description/0") || docs.get("catalogue/" + id + "/description/0");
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
module.exports = { matches, search, pages, fortRecord, routeRecords };
