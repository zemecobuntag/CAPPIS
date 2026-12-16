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

const W = (education, experience, productivity, teaching, growth, institutional, extension) => ({ education, experience, productivity, teaching, growth, institutional, extension });

export const DEFAULT_SETUP = {
  // ISRP Annex Table 2. Instructor and Assistant Professor use 1.0 (IAPP form instructions). "-" in the table = 0.
  weights: {
    Instructor: W(1, 1, 1, 1, 1, 1, 1),
    'Assistant Professor': W(1, 1, 1, 1, 1, 1, 1),
    'Associate Professor': W(0.3, 0.4, 0.7, 0.4, 0.2, 0.2, 0.2),
    'Full Professor': W(0.2, 0.3, 0.8, 0.4, 0.1, 0.3, 0.3),
    'Research Professor': W(0.1, 0.2, 0.9, 0.4, 0, 0.4, 0.4),
    'University Professor': W(0, 0.1, 1, 0.4, 0, 0.6, 0.6),
  },
  base: {
    Instructor: 0,
    'Assistant Professor': 0,
    'Associate Professor': 70,
    'Full Professor': 100,
    'Research Professor': 280,
    'University Professor': 420,
  },
  // Points needed for each rank and level (Figma "Points needed for each rank"). null = the rank has no such level.
  levels: {
    Instructor: [30, 40, 50, null, null, null],
    'Assistant Professor': [60, 70, 80, 90, null, null],
    'Associate Professor': [100, 110, 120, 130, 140, null],
    'Full Professor': [155, 170, 185, 200, 215, 230],
    'Research Professor': [350, null, null, null, null, null],
    'University Professor': [500, null, null, null, null, null],
  },
  // Rank-table versions. A saved change makes the next version.
  version: 5,
  inUse: 'AY 2026–2027',
};

// Ranks whose weights the admin can edit. Instructor and Assistant Professor always use 1.
export const WEIGHTED_RANKS = ['Associate Professor', 'Full Professor', 'Research Professor', 'University Professor'];

// Starting requirements with their ISRP 2005 raw points (admin can edit them).
export const CREDENTIAL_TYPES = {
  education: [
    { label: 'Doctorate degree', points: 65 },
    { label: 'Master’s degree', points: 45 },
    { label: 'Bachelor’s degree', points: 30 },
    { label: 'Additional master’s degree', points: 10 },
  ],
  experience: [
    { label: 'Teaching in one’s field at MSU (per year)', points: 5 },
    { label: 'Teaching in one’s field outside MSU (per year)', points: 4 },
    { label: 'Unbroken service at MSU (per 5 years)', points: 5 },
  ],
  productivity: [
    { label: 'Journal article, international refereed', points: 15 },
    { label: 'Journal article, national refereed', points: 12 },
    { label: 'Book (general, professional, scientific)', points: 25 },
  ],
  teaching: [
    { label: 'TER of 90 for one semester', points: 3 },
    { label: 'TER of 95 for one semester', points: 4 },
  ],
  growth: [
    { label: 'Board or licensure exam passed', points: 10 },
    { label: 'National award', points: 5 },
    { label: 'National seminar attended', points: 1 },
  ],
  institutional: [
    { label: 'Standing committee chair (per year)', points: 2 },
    { label: 'Standing committee member (per year)', points: 1 },
    { label: 'Student organization adviser (per year)', points: 0.5 },
  ],
  extension: [
    { label: 'Training coordinator, national (per project per semester)', points: 3 },
    { label: 'Resource person, local (per project per semester)', points: 0.5 },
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
    const w = Number(setup.weights[rank]?.[c.key] ?? 0);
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
// Highest rank and level whose points needed (setup.levels) the rounded total reaches, e.g. 66.9 → "Assistant Professor I · 67 pts".
const LEVEL_ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
export function projectedRank(total, setup = DEFAULT_SETUP) {
  const pts = Math.round(Number(total) || 0);
  let best = null;
  for (const name of RANK_NAMES) {
    (setup.levels?.[name] || []).forEach((need, i) => { if (need !== null && need !== undefined && pts >= Number(need)) best = `${name} ${LEVEL_ROMAN[i]}`; });
  }
  return best ? `${best} · ${pts} pts` : '—';
}

// Requirements an applicant can pick now: a retired one stays until the cycle its retirement takes effect.
export const pickableTypes = (list = [], ay = '') => list.filter((t) => !t.retired || (t.retiredInfo?.from && !t.retiredInfo.from.startsWith(ay)));