const basics = [
  ['Essentials', 'Water'], ['Essentials', 'Trek footwear'], ['Essentials', 'ID and cash'],
  ['Safety & tech', 'First aid'], ['Safety & tech', 'Charged phone'], ['Safety & tech', 'Offline route information'],
  ['Food & hydration', 'Trail snacks'],
];
const seasonal = {
  winter: [['Clothing', 'Warm layer']],
  summer: [['Clothing', 'Cap'], ['Essentials', 'High-SPF sunscreen'], ['Food & hydration', 'Extra electrolytes']],
  monsoon: [['Clothing', 'Rain protection'], ['Clothing', 'Extra socks'], ['Essentials', 'Waterproof dry bag']],
};
const aliases = { 'raincoat': 'rain protection', 'poncho': 'rain protection', 'headlamp': 'flashlight', 'torch': 'flashlight', 'first aid kit': 'first aid' };
const keyOf = item => aliases[item.toLowerCase().trim()] || item.toLowerCase().trim();

export function filterChecklist({ season, difficulty, overnight, late, durationHours, required = [], missing = [], packed = [] }) {
  const rows = [...basics, ...(seasonal[season] || [])];
  if (/hard|difficult|extreme/i.test(difficulty || '')) {
    rows.push(['Safety & tech', 'Review technical gear with a qualified guide'], ['Clothing', 'Gloves']);
  }
  if (durationHours >= 6) rows.push(['Safety & tech', 'Power bank']);
  if (durationHours >= 3) rows.push(['Food & hydration', 'Food']);
  if (overnight || late) rows.push(['Safety & tech', 'Flashlight']);
  if (overnight) rows.push(['Essentials', 'Sleeping bag'], ['Food & hydration', 'Packed dinner']);
  const items = new Map(rows.map(([category, label]) => [keyOf(label), { category, label }]));
  const missingKeys = new Set(missing.filter(item => typeof item === 'string').map(keyOf));
  for (const item of [...required, ...missing]) {
    if (typeof item !== 'string' || !item.trim()) continue;
    const key = keyOf(item);
    items.set(key, { ...(items.get(key) || { category: 'Sentinel essentials', label: item }), isMissingFromSentinel: missingKeys.has(key) });
  }
  const packedKeys = new Set(packed.filter(item => typeof item === 'string').map(keyOf));
  const categories = ['Essentials', 'Clothing', 'Food & hydration', 'Safety & tech', 'Sentinel essentials'];
  return [...items].map(([key, item]) => ({ ...item, packed: packedKeys.has(key) }))
    .sort((a, b) => categories.indexOf(a.category) - categories.indexOf(b.category));
}
