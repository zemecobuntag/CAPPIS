import { EVAL, DELIB, BOR } from './outcomes.js';

// Records Archive: completed applications kept by HRMD, organized Year > Quarter > Applicant
// (SRS FR-HRM-10, FR-EVL-10, NFR-REL-01).

export const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];
export const QUARTER_LABEL = {
  Q1: 'January to March',
  Q2: 'April to June',
  Q3: 'July to September',
  Q4: 'October to December',
};

// Quarter a date (YYYY-MM-DD) falls in, e.g. 2026-12-15 -> { year: 2026, quarter: 'Q4' }.
export function quarterOf(iso) {
  const [y, m] = String(iso).split('-').map(Number);
  return { year: y, quarter: QUARTERS[Math.floor((m - 1) / 3)] };
}

export function nextQuarter({ year, quarter }) {
  const i = QUARTERS.indexOf(quarter);
  return i === 3 ? { year: year + 1, quarter: 'Q1' } : { year, quarter: QUARTERS[i + 1] };
}

export const periodLabel = ({ year, quarter }) => `${year} › ${quarter}`;

// What the record ended with: the BOR decision if there is one, else the deliberation outcome.
export const finalOutcome = (r) => r.bor?.decision || r.outcome;

export function countOutcomes(records) {
  return {
    total: records.length,
    approved: records.filter((r) => r.bor?.decision === BOR.YES).length,
    forCorrection: records.filter((r) => r.outcome === DELIB.CORR).length,
  };
}

// Years present in the archive, newest first.
export function archiveYears(archive) {
  return [...new Set(archive.map((r) => r.year))].sort((a, b) => b - a);
}

export function matchesName(record, q) {
  return !q.trim() || record.name.toLowerCase().includes(q.trim().toLowerCase());
}

const NAMES = [
  'C. Abella', 'J. Bacus', 'R. Cabahug', 'M. Dagatan', 'E. Estoque', 'F. Gamboa', 'L. Hinay', 'P. Ibañez',
  'A. Jumawan', 'K. Lagura', 'N. Macaraeg', 'O. Nacua', 'V. Ocampo', 'S. Palacio', 'T. Quijano', 'G. Ramos',
  'H. Sabandal', 'I. Tabanao', 'W. Ugdang', 'Y. Villamor', 'Z. Wenceslao', 'B. Yap', 'D. Zamora', 'Q. Alcala',
  'U. Borja', 'X. Cuenca', 'C. Dela Cruz', 'J. Enriquez', 'R. Fuentes', 'M. Galarrita',
];
const COLLEGES = ['Department of Biology', 'Department of Chemistry', 'Department of Mathematics', 'Department of Marine Science', 'Department of Information Technology', 'Department of Physics'];
const RANKS = ['Assistant Professor', 'Associate Professor', 'Professor'];
const EVALUATORS = ['J. Reyes', 'K. Aquino', 'S. Navarro', 'B. Tan'];
// Day each sample cycle was closed, by quarter.
const CLOSED_ON = { Q1: '05-20', Q2: '08-19', Q3: '11-18', Q4: '02-20' };

// [year, quarter, approved, deferred]
const PLAN = [
  [2024, 'Q1', 2, 0], [2024, 'Q2', 2, 0], [2024, 'Q3', 1, 1], [2024, 'Q4', 2, 0],
  [2025, 'Q1', 2, 1], [2025, 'Q2', 2, 0], [2025, 'Q3', 2, 0], [2025, 'Q4', 2, 1],
  [2026, 'Q1', 2, 1], [2026, 'Q2', 2, 0], [2026, 'Q3', 3, 1],
];

export function seedArchive() {
  const out = [];
  let n = 0;
  let res = 12;
  for (const [year, quarter, approved, deferred] of PLAN) {
    const closedYear = quarter === 'Q4' ? year + 1 : year;
    const closedAt = `${closedYear}-${CLOSED_ON[quarter]}`;
    const next = nextQuarter({ year, quarter });
    for (let i = 0; i < approved + deferred; i += 1) {
      const isDeferred = i >= approved;
      const name = NAMES[n % NAMES.length];
      const appliedRank = RANKS[n % RANKS.length];
      out.push({
        id: `arc-${year}-${quarter}-${i}`,
        year,
        quarter,
        name,
        college: COLLEGES[n % COLLEGES.length],
        appliedRank,
        evaluator: EVALUATORS[n % EVALUATORS.length],
        points: Number((70 + ((n * 7.31) % 45)).toFixed(3)),
        evalOutcome: isDeferred ? EVAL.REV : EVAL.PASS,
        outcome: isDeferred ? DELIB.CORR : DELIB.REC,
        bor: isDeferred ? null : { decision: BOR.YES, number: `BOR Resolution No. ${String(res++).padStart(3, '0')}, S. ${closedYear}`, date: closedAt },
        nextStep: isDeferred ? `Rolled over to ${periodLabel(next)}` : '',
        closedAt,
        docs: (() => {
          const slug = name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
          return [
            { label: 'COA', file: `${slug}-coa.pdf`, status: 'Verified' },
            { label: 'CFP · Faculty teaching load', file: `${slug}-ftl.pdf`, status: 'Verified' },
            { label: 'CFP · Service record', file: `${slug}-service-record.pdf`, status: isDeferred ? 'Revision requested' : 'Verified' },
            { label: 'Productivity · Journal article', file: `${slug}-journal-article.pdf`, status: 'Verified' },
          ];
        })(),
      });
      n += 1;
    }
  }
  return out;
}
