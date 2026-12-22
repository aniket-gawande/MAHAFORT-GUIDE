// Shared fort coordinates and driving destination resolver.
// Historically accurate locations for Maharashtra forts + district-centre fallbacks.

export const FORT_COORDINATES = {
  // Forts with detail pages
  'Sinhagad Fort': [18.3664, 73.7558],
  'Sindhudurg Fort': [16.0371, 73.4589],
  'Vishalgad Fort': [16.7544, 73.8419],
  'Murud Janjira Fort': [18.2917, 72.9636],
  'Lohagad Fort': [18.7083, 73.4750],
  'Tung Fort': [18.6833, 73.4333],

  // Enriched forts
  'Raigad Fort': [18.2353, 73.4469],
  'Rajgad Fort': [18.2472, 73.6833],
  'Torna Fort': [18.2767, 73.6225],
  'Pratapgad Fort': [17.9328, 73.5786],
  'Shivneri Fort': [19.2050, 73.8678],
  'Panhala Fort': [16.8119, 74.1108],
  'Harishchandragad Fort': [19.3894, 73.7789],
  'Daulatabad Fort': [19.9433, 75.2128],
  'Purandar Fort': [18.2808, 73.9817],
  'Vijaydurg Fort': [16.5631, 73.3381],

  // Batch 3
  'Rajmachi Fort': [18.8350, 73.4000],
  'Ajinkyatara Fort': [17.6722, 73.9933],
  'Suvarnadurg Fort': [17.8167, 73.1333],
  'Tikona Fort': [18.6519, 73.4833],
  'Vasota Fort': [17.7833, 73.8500],

  // Batch 4
  'Salher Fort': [20.6722, 73.7306],
  'Korigad Fort': [18.6450, 73.4833],
  'Mahuli Fort': [19.6333, 73.3833],
  'Ghangad Fort': [18.4167, 73.4500],
  'Kulaba Fort': [18.6444, 72.8778],

  // Batch 5
  'Visapur Fort': [18.7286, 73.5131],
  'Rohida Fort': [18.1500, 73.6667],
  'Prabalgad Fort': [19.0333, 73.3833],
  'Ratangad Fort': [19.5167, 73.6833],
  'Harihar Fort': [19.8833, 73.7833],

  // Batch 6
  'Karnala Fort': [18.8833, 73.1167],
  'Jivdhan Fort': [19.4500, 73.5833],
  'Korlai Fort': [18.5333, 72.9000],
  'Chavand Fort': [19.3000, 73.3000],
  'Mulher Fort': [20.6500, 73.7167],

  // Batch 7
  'Kalsubai Peak': [19.6017, 73.7100],
  'Malhargad Fort': [18.3500, 74.1833],
  'Pandavgad Fort': [17.1000, 74.0333],
  'Hadsar Fort': [19.4000, 73.5167],
  'Bhairavgad Fort': [19.4389, 73.7250],

  // Batch 8
  'Mangitungi Fort': [20.5833, 73.9500],
  'Anjaneri Fort': [19.9667, 73.6833],
  'Sudhagad Fort': [18.5403863, 73.3206308],
  'Avchitgad Fort': [17.3333, 73.6000],
  'Kamalgad Fort': [17.1833, 73.7000],

  // Batch 9
  'Naldurg Fort': [17.8167, 76.2833],
  'Paranda Fort': [18.2500, 76.0667],
  'Gharapuri Fort': [18.9625, 72.9314],
  'Gharapuri (Elephanta Island)': [18.9625, 72.9314],
  'Rangana Fort': [16.7333, 73.8500],
  'Kalavantindurg Fort': [19.0333, 73.3667],

  // Additional forts
  'Antur Fort': [20.1500, 76.6667],
  'Waghala Fort': [19.0000, 73.4000],
  'Rohilagad Fort': [18.7333, 73.5833],
  'Sitabuldi Fort': [21.1458, 79.0882],
  'Gawilgad Fort': [21.3833, 77.4333],
  'Narnala Fort': [21.0833, 76.5167],
  'Balapur Fort': [20.7333, 76.8000],
  'Manikgad Fort': [19.0833, 73.5500],
  'Achalpur Fort': [21.2597, 77.5117],
  'Bhamragad Fort': [20.0333, 80.3667],
  'Sindkhed Raja Fort': [20.2833, 76.1833],
  'Bhushangad Fort': [17.9167, 73.6667],
  'Chandangad Fort': [16.0833, 73.8500],
  'Pavangad Fort': [16.3833, 73.8500],
  'Bhorgiri Fort': [19.0667, 73.5167],
  'Solapur Bhuikot Fort': [17.6667, 75.9167],

  // Newly generated forts
  'Revdanda Fort': [18.5500, 72.9333],
  'Markandey Fort': [20.2500, 73.4833],
  'Laling Fort': [20.5833, 74.7500],
  'Kandhar Fort': [18.8833, 76.8167],
  'Udgir Fort': [18.3833, 77.1167],
  'Hatgad Fort': [20.3667, 73.7167],
  'Songad Fort': [16.3167, 73.6333],
  'Arnala Fort': [19.4667, 72.7333],
  'Kelve Fort': [19.6167, 72.7667],
  'Underi Fort': [18.8167, 72.8833],
  'Bankot Fort': [17.9833, 73.0333],
  'Jaigad Fort': [17.3000, 73.2167],
  'Achala Fort': [19.6833, 73.7333],
  'Toranmal Fort': [21.5500, 73.9500],
  'Kanhergarh Fort': [16.2333, 73.7500],
  'Pisolgad Fort': [16.5833, 73.5000],
  'Ausa Fort': [18.2500, 76.5000],
  'Dharur Fort': [18.8167, 76.1000],
  'Ambad Fort': [19.6000, 75.9333],
  'Parbhani Fort': [19.2667, 76.7833],
  'Mahur Fort': [19.8889, 77.9306],
};

// District centre fallback coordinates for forts without known coordinates
export const DISTRICT_CENTERS = {
  'Nandurbar': [21.38, 74.24], 'Dhule': [20.90, 74.78], 'Jalgaon': [21.02, 75.57],
  'Buldhana': [20.53, 76.18], 'Akola': [20.71, 77.00], 'Washim': [20.12, 77.15],
  'Amravati': [20.93, 77.75], 'Yavatmal': [20.38, 78.12], 'Wardha': [20.75, 78.60],
  'Nagpur': [21.15, 79.10], 'Bhandara': [21.17, 79.65], 'Gondia': [21.45, 80.20],
  'Chandrapur': [20.05, 79.30], 'Gadchiroli': [20.18, 80.02],
  'Palghar': [19.80, 72.77], 'Thane': [19.35, 73.00], 'Mumbai': [19.0760, 72.8777],
  'Raigad': [18.25, 73.20], 'Ratnagiri': [17.00, 73.32],
  'Sindhudurg': [16.05, 73.55], 'Nashik': [20.00, 73.80],
  'Ahmednagar': [19.10, 74.75], 'Pune': [18.52, 74.00],
  'Satara': [17.68, 74.00], 'Sangli': [16.86, 74.58],
  'Kolhapur': [16.70, 74.24], 'Solapur': [17.69, 75.91],
  'Aurangabad': [19.88, 75.34], 'Chhatrapati Sambhajinagar': [19.88, 75.34],
  'Jalna': [19.83, 75.90], 'Beed': [18.99, 75.74],
  'Osmanabad': [18.19, 76.05], 'Dharashiv': [18.19, 76.05],
  'Dharashiv (Osmanabad)': [18.19, 76.05], 'Latur': [18.40, 76.56],
  'Nanded': [19.15, 77.32], 'Hingoli': [19.72, 77.15], 'Parbhani': [19.27, 76.77],
};

// Sea forts must route road vehicles to their departure jetty, with a boat leg to the island fort.
export const ACCESS_POINT_OVERRIDES = {
  murud_janjira: {
    coords: [18.2948, 72.9618],
    fortCoords: [18.2900, 72.9627],
    label: 'Rajapuri Jetty (for Murud Janjira Fort)',
    isJetty: true,
    jettyNote: 'Road routes end at Rajapuri Jetty. Take a 15–20 min boat ferry to reach the island fort.',
  },
  janjira: {
    coords: [18.2948, 72.9618],
    fortCoords: [18.2900, 72.9627],
    label: 'Rajapuri Jetty (for Murud Janjira Fort)',
    isJetty: true,
    jettyNote: 'Road routes end at Rajapuri Jetty. Take a 15–20 min boat ferry to reach the island fort.',
  },
  sindhudurg: {
    coords: [16.0540, 73.4620],
    fortCoords: [16.0369, 73.4657],
    label: 'Malvan Jetty (for Sindhudurg Fort)',
    isJetty: true,
    jettyNote: 'Road routes end at Malvan Jetty. Take a 10–15 min boat ferry to reach the island fort.',
  },
};

const normalizeKey = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

const lookupOverride = (fort) => {
  const candidates = [fort._id, fort.id, fort.name];
  for (const raw of candidates) {
    const key = normalizeKey(raw);
    if (!key) continue;
    if (ACCESS_POINT_OVERRIDES[key]) return ACCESS_POINT_OVERRIDES[key];
    const withoutSuffix = key.replace(/_fort$/, '');
    if (ACCESS_POINT_OVERRIDES[withoutSuffix]) return ACCESS_POINT_OVERRIDES[withoutSuffix];
  }
  return null;
};

const lookupNamedCoords = (name) => {
  if (!name) return null;
  const trimmed = String(name).trim();
  if (FORT_COORDINATES[trimmed]) return FORT_COORDINATES[trimmed];

  const withFort = `${trimmed} Fort`;
  if (FORT_COORDINATES[withFort]) return FORT_COORDINATES[withFort];

  const normalized = normalizeKey(trimmed);
  const normalizedWithoutFort = normalized.replace(/_fort$/, '');
  for (const [entryName, entryCoords] of Object.entries(FORT_COORDINATES)) {
    const entryKey = normalizeKey(entryName);
    if (entryKey === normalized || entryKey.replace(/_fort$/, '') === normalizedWithoutFort) {
      return entryCoords;
    }
  }
  return null;
};

const parseExplicitCoords = (fort) => {
  const raw = fort?.location?.coordinates;
  if (!raw || raw.lat == null || raw.lng == null) return null;
  if (raw.lat === '' || raw.lng === '') return null;
  const lat = Number(raw.lat);
  const lng = Number(raw.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lat, lng];
};

/**
 * Resolves the driving destination for a fort.
 * Returns { coords: [lat, lng], label, isApproximate, isJetty, jettyNote, fortCoords } or null.
 */
export const resolveFortDestination = (fort) => {
  if (!fort || typeof fort !== 'object') return null;

  const override = lookupOverride(fort);
  if (override) {
    return {
      coords: [...override.coords],
      label: override.label,
      isApproximate: false,
      isJetty: true,
      jettyNote: override.jettyNote,
      fortCoords: [...override.fortCoords],
    };
  }

  const label = fort.name || 'Fort';

  const explicit = parseExplicitCoords(fort);
  if (explicit) {
    return {
      coords: explicit,
      label,
      isApproximate: false,
      isJetty: false,
      jettyNote: null,
      fortCoords: explicit,
    };
  }

  const named = lookupNamedCoords(fort.name);
  if (named) {
    return {
      coords: [...named],
      label,
      isApproximate: false,
      isJetty: false,
      jettyNote: null,
      fortCoords: [...named],
    };
  }

  const district = fort.location?.district;
  if (district && DISTRICT_CENTERS[district]) {
    const center = [...DISTRICT_CENTERS[district]];
    return {
      coords: center,
      label: `${district} District Center (${label})`,
      isApproximate: true,
      isJetty: false,
      jettyNote: null,
      fortCoords: center,
    };
  }

  return null;
};
