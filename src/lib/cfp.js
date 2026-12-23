// CFP requirements (Considerations for Promotion), from the Figma A10–A12.
// Saved shape: { appointment: { files: [appointment, serviceRecord] }, service: { start },
//   units: { units, semester, year, files: [ftl] }, ter: { scores: [4], files: [report] },
//   rank: { [optionKey]: { on, mode: 'new' | 'reuse', entries: [{ title, file, link }], reuse: [ids] } }, bor: { file } }

export const SEMESTERS = ['1st semester', '2nd semester', 'Summer'];
export const TER_MIN = 85;

// The rank requirement options for Assistant Professor (Figma A10, "Pick at least one option").
// shortcut: one option list for every applied rank, split per rank when the other ranks are designed.
export const RANK_OPTIONS = [
  { key: 'publication', title: '1. Publication of a paper, or its equivalent', need: 1, noun: 'Publication', kind: 'publication' },
  { key: 'research', title: '2. Involved in at least two researches', need: 2, noun: 'Research', kind: 'research' },
  { key: 'materials', title: '3. Involved in producing two instructional materials', need: 2, noun: 'Instructional material', kind: 'material' },
  { key: 'extension', title: '4. Involved in two regional extension projects', need: 2, noun: 'Extension project', kind: 'extension' },
  { key: 'services', title: '5. Two significant institutional services', need: 2, noun: 'Institutional service', kind: 'service' },
];

// Credentials the BOR approved in an earlier promotion (Figma sample data, BOR Res. 88).
export const APPROVED = [
  { id: 'pub-seaweed', kind: 'publication', title: 'A study on seaweed growth in Naawan Bay', meta: 'Journal article · Approved for Instructor III · BOR Res. 88, Jun 20, 2023', detail: 'Philippine Journal of Fisheries · Published March 2023', badge: ['Confirmed', 'green'], res: 'BOR Res. 88, Jun 20, 2023' },
  { id: 'pub-crab', kind: 'publication', title: 'Mangrove crab survey in Misamis Oriental', meta: 'Paper read, regional · Approved for Instructor III · BOR Res. 88, Jun 20, 2023', detail: 'Regional research conference · Read October 2022', badge: ['Entered by you', 'yellow'], res: 'BOR Res. 88, Jun 20, 2023' },
  { id: 'pub-hatchery', kind: 'publication', title: 'Notes on fish hatchery water quality', meta: 'Approved for Instructor II · BOR Res. 41, Jun 15, 2020', detail: '', badge: ['Used in another slot', 'gray'], used: true, res: 'BOR Res. 41, Jun 15, 2020' },
];

// The four semesters before the cycle's academic year, e.g. AY 2026–2027 → AY 2024–2025 1st … AY 2025–2026 2nd.
export function terSemesters(ay) {
  const y = Number(String(ay).match(/\d{4}/)?.[0] || new Date().getFullYear());
  return [y - 2, y - 1].flatMap((s) => [`AY ${s}–${s + 1} · 1st`, `AY ${s}–${s + 1} · 2nd`]);
}

export function serviceLength(start, today = new Date()) {
  if (!start) return null;
  const d = new Date(`${start}T00:00:00`);
  if (Number.isNaN(d.getTime()) || d > today) return null;
  let months = (today.getFullYear() - d.getFullYear()) * 12 + today.getMonth() - d.getMonth();
  if (today.getDate() < d.getDate()) months -= 1;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return { months, text: `${y} year${y === 1 ? '' : 's'}, ${m} month${m === 1 ? '' : 's'}`, meets: months >= 24 };
}

export function terAverage(scores = []) {
  const nums = scores.map(Number);
  if (scores.length < 4 || scores.some((s) => String(s ?? '').trim() === '') || nums.some((n) => Number.isNaN(n) || n < 0 || n > 100)) return null;
  return nums.reduce((s, n) => s + n, 0) / 4;
}

const optionDone = (opt, e = {}) => (e.mode === 'reuse'
  ? (e.reuse || []).length >= opt.need
  : (e.entries || []).filter((x) => x?.title?.trim() && x?.file).length >= opt.need);

export const reusing = (f) => RANK_OPTIONS.filter((o) => f.rank?.[o.key]?.on && f.rank[o.key].mode === 'reuse');

// Every problem that blocks a submit, as [itemKey, text] for the A11 error list.
export function cfpProblems(f = {}) {
  const out = [];
  const files = f.appointment?.files || [];
  if (!files[0]) out.push(['appointment', 'I. Permanent status: copy of the appointment']);
  if (!files[1]) out.push(['appointment', 'I. Permanent status: service record']);
  const len = serviceLength(f.service?.start);
  if (!f.service?.start) out.push(['service', 'II. Two years of service: start date of service']);
  else if (!len) out.push(['service', 'II. Two years of service: enter a valid start date, not in the future']);
  else if (!len.meets) out.push(['service', 'II. Two years of service: needs at least 2 years']);
  const u = f.units || {};
  if (!String(u.units || '').trim()) out.push(['units', 'III. At least 3 units: units']);
  else if (!(Number(u.units) >= 3)) out.push(['units', 'III. At least 3 units: needs at least 3 units']);
  if (!u.semester) out.push(['units', 'III. At least 3 units: semester']);
  if (!u.year) out.push(['units', 'III. At least 3 units: school year']);
  if (!u.files?.[0]) out.push(['units', 'III. At least 3 units: report on faculty teaching load (FTL)']);
  const avg = terAverage(f.ter?.scores);
  if (avg === null) out.push(['ter', 'IV. Route 3: TER for the last four semesters (0 to 100)']);
  else if (avg < TER_MIN) out.push(['ter', `IV. Route 3: average TER needs Very Satisfactory (${TER_MIN}+)`]);
  if (!f.ter?.files?.[0]) out.push(['ter', 'IV. Route 3: report of TER']);
  const on = RANK_OPTIONS.filter((o) => f.rank?.[o.key]?.on);
  if (!on.length) out.push(['rank', 'Rank requirement: pick at least one option']);
  // One option is enough, but every option the applicant ticked must be complete.
  for (const o of on) if (!optionDone(o, f.rank[o.key])) out.push(['rank', `Rank requirement: complete option ${o.title}, or untick it`]);
  const re = reusing(f);
  if (re.length && !f.bor?.file) out.push(['bor', `BOR-approved form: needed because option ${re.map((o) => o.title.split('.')[0]).join(', ')} ${re.length > 1 ? 'are' : 'is'} set to Reuse approved`]);
  return out;
}

export const cfpComplete = (f) => cfpProblems(f).length === 0;

// Review items an evaluator checks, one per CFP row (ids match the applicant's feedback keys).
export function cfpReviewItems(f) {
  const names = (arr) => (arr || []).filter(Boolean).map((x) => x.name).join(', ');
  const len = serviceLength(f.service?.start);
  const avg = terAverage(f.ter?.scores);
  const items = [
    { key: 'appointment', title: 'I. Permanent status', file: names(f.appointment?.files) },
    { key: 'service', title: 'II. Two years of service', file: len ? `Start ${f.service.start} · ${len.text} · uses row I record` : 'Uses row I record' },
    { key: 'units', title: 'III. At least 3 units', file: `${f.units?.units || '?'} units · ${f.units?.semester || ''} ${f.units?.year || ''} · ${names(f.units?.files)}` },
    { key: 'ter', title: 'IV. Route 3: TER, 4 semesters', file: `${avg === null ? 'Average —' : `Average ${avg.toFixed(2)}`} · ${names(f.ter?.files)}` },
  ];
  for (const o of RANK_OPTIONS) {
    const e = f.rank?.[o.key];
    if (!e?.on) continue;
    const file = e.mode === 'reuse'
      ? `Reused: ${(e.reuse || []).map((id) => APPROVED.find((a) => a.id === id)?.title).filter(Boolean).join(', ')}`
      : (e.entries || []).filter((x) => x?.title).map((x) => `${x.title}${x.file ? ` (${x.file.name})` : ''}`).join(', ');
    items.push({ key: `rank-${o.key}`, title: `Rank requirement · ${o.title}`, file });
  }
  if (f.bor?.file) items.push({ key: 'bor', title: 'BOR-approved form', file: f.bor.file.name });
  return items;
}