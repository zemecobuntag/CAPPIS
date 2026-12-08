// ISRP / Form 2 points. Weighted raw points + base points of the applied rank.
export const CRITERIA = [
  { key: 'education', label: 'Educational Attainment', hint: 'Diploma, transcript or certificate of units earned.' },
  { key: 'experience', label: 'Work Experience', hint: 'Service record or certificate of employment.' },
  { key: 'productivity', label: 'Productivity', hint: 'Journal articles, books, creative works and similar outputs.' },
  { key: 'teaching', label: 'Teaching Efficiency Rating', hint: 'Teaching efficiency rating forms for the period.' },
  { key: 'growth', label: 'Professional Growth', hint: 'Trainings, seminars, awards and memberships.' },
  { key: 'institutional', label: 'Institutional Services', hint: 'Committee work, designations and administrative services.' },
  { key: 'extension', label: 'Extension Services', hint: 'Extension projects and community training delivered.' },
];

export const RANK_NAMES = [
  'Instructor',
  'Assistant Professor',
  'Associate Professor',
  'Full Professor',
  'Research Professor',
  'University Professor',
];

export const DEFAULT_SETUP = {
  weights: {
    education: 0.3,
    experience: 0.4,
    productivity: 0.7,
    teaching: 0.4,
    growth: 0.2,
    institutional: 0.2,
    extension: 0.2,
  },
  base: {
    Instructor: 0,
    'Assistant Professor': 0,
    'Associate Professor': 70,
    'Full Professor': 100,
    'Research Professor': 280,
    'University Professor': 420,
  },
};

// Sample point values per credential type (demo data, not the official table).
export const CREDENTIAL_TYPES = {
  education: [
    { label: 'Master’s degree', points: 25 },
    { label: 'Doctorate degree', points: 45 },
    { label: 'Units earned toward a degree', points: 10 },
  ],
  experience: [
    { label: 'Service record (per 5 years)', points: 8 },
    { label: 'Certificate of employment', points: 4 },
  ],
  productivity: [
    { label: 'Journal article (international)', points: 15 },
    { label: 'Journal article (local)', points: 8 },
    { label: 'Book or book chapter', points: 20 },
  ],
  teaching: [
    { label: 'Teaching efficiency rating (per semester)', points: 12 },
  ],
  growth: [
    { label: 'Training or seminar certificate', points: 4 },
    { label: 'Award or recognition', points: 7 },
  ],
  institutional: [
    { label: 'Committee membership', points: 5 },
    { label: 'Designation or administrative post', points: 9 },
  ],
  extension: [
    { label: 'Extension project', points: 10 },
    { label: 'Community training delivered', points: 6 },
  ],
};

// Editable requirement list per category (admin can add, edit and retire).
DEFAULT_SETUP.types = Object.fromEntries(
  Object.entries(CREDENTIAL_TYPES).map(([k, list]) => [k, list.map((t, i) => ({ id: `${k}-${i}`, ...t, retired: false }))]),
);

export const round3 = (n) => Math.round((Number(n) + Number.EPSILON) * 1000) / 1000;
export const fmt = (n) => Number(n || 0).toFixed(3);

export function sumRaw(credentials = []) {
  const raw = {};
  for (const c of CRITERIA) raw[c.key] = 0;
  for (const c of credentials) raw[c.criterion] = (raw[c.criterion] || 0) + Number(c.points || 0);
  return raw;
}

export function computePoints(raw = {}, rank = 'Associate Professor', setup = DEFAULT_SETUP) {
  const rows = CRITERIA.map((c) => {
    const r = Number(raw[c.key] || 0);
    const w = Number(setup.weights[c.key] ?? 0);
    return { key: c.key, label: c.label, raw: r, weight: w, weighted: r * w };
  });
  const subtotal = rows.reduce((s, r) => s + r.weighted, 0);
  const base = Number(setup.base[rank] ?? 0);
  return { rows, subtotal, base, total: subtotal + base };
}

// Highest rank whose base points do not exceed the total.
export function computedRank(total, setup = DEFAULT_SETUP) {
  let result = RANK_NAMES[0];
  for (const name of RANK_NAMES) {
    if (Number(setup.base[name]) <= total + 1e-9) result = name;
  }
  return result;
}
