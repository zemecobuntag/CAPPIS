import { submissionItems } from '../lib/items.js';
import { DEFAULT_SETUP } from '../lib/points.js';
import { seedArchive } from './archive.js';
import { EVAL, DELIB } from './outcomes.js';

export { EVAL, DELIB, BOR, OUTCOME_TONE } from './outcomes.js';

export const RESTRICTED_MSG =
  'This account is restricted for 1 hour after 5 failed log-in attempts.';
export const WRONG_MSG = 'Email or password is incorrect. Check both and try again.';

export const STAGES = [
  'COA',
  'CFP requirements',
  'Rank credentials',
  'Evaluation',
  'Deliberation',
  'Final revisions',
  'BOR resolution',
];

// The evaluator has cleared the CFP requirements, so credentials are open.
export const cfpCleared = (a) => !!a.cfpCleared || a.progress >= 3;

// Applicants still in the current cycle (not yet moved to the Records Archive).
export const activeApplicants = (state) => state.applicants.filter((a) => !a.archived);

// Application status (manuscript: View Application Status). Pass state so open
// revision requests and a For Correction deliberation show as For Revision.
export function statusOf(a, state) {
  if (a.progress >= 6) return 'BOR Decision Recorded';
  const openFeedback = (state?.feedback?.[a.id] || []).some((f) => !f.resolved);
  if (openFeedback || state?.deliberation?.[a.id]?.outcome === DELIB.CORR) return 'For Revision';
  if (a.progress === 5) return 'Deliberated';
  if (a.progress >= 2 && a.evaluatorId) return 'Under Evaluation';
  if (a.progress >= 1) return 'Submitted';
  return 'Draft';
}

const P = (id, name, college, rank, evaluatorId, progress, points, extra = {}) => ({
  id,
  name,
  email: `${id.replace(/-/g, '.')}@msunaawan.edu.ph`,
  college,
  rank,
  appliedRank: 'Associate Professor',
  type: 'regular',
  evaluatorId,
  progress,
  points,
  orientationSent: true,
  activated: true,
  ...extra,
});

export function initialState() {
  const applicants = [
    P('m-cruz', 'M. Cruz', 'College of Environment and Life Sciences', 'Assistant Professor', 'ev-reyes', 3, 71.435, { activated: false }),
    P('l-dizon', 'L. Dizon', 'College of Education and Social Sciences', 'Assistant Professor', 'ev-reyes', 3, 38.5),
    P('r-mendoza', 'R. Mendoza', 'College of Environment and Life Sciences', 'Assistant Professor', 'ev-reyes', 4, 112.25),
    P('t-ramos', 'T. Ramos', 'College of Fisheries and Marine Science', 'Assistant Professor', 'ev-aquino', 3, 74.5, { activated: false }),
    P('d-flores', 'D. Flores', 'College of Business and Allied Sciences', 'Assistant Professor', null, 3, 69.2),
    P('a-santos', 'A. Santos', 'College of Business and Allied Sciences', 'Instructor', null, 0, 0, { email: 'applicant@msunaawan.edu.ph', appliedRank: 'Assistant Professor', rankLevel: 'III', appliedLevel: 'I' }),
    P('p-garcia', 'P. Garcia', 'College of Environment and Life Sciences', 'Assistant Professor', null, 3, 66.8),
    P('n-villanueva', 'N. Villanueva', 'College of Education and Social Sciences', 'Assistant Professor', 'ev-aquino', 3, 72.1),
    P('e-mercado', 'E. Mercado', 'College of Environment and Life Sciences', 'Assistant Professor', 'ev-navarro', 4, 79.6),
    P('h-castillo', 'H. Castillo', 'College of Environment and Life Sciences', 'Assistant Professor', 'ev-reyes', 3, 70.4),
    P('j-pascual', 'J. Pascual', 'College of Fisheries and Marine Science', 'Assistant Professor', 'ev-reyes', 4, 81.3),
    P('k-uy', 'K. Uy', 'College of Fisheries and Marine Science', 'Instructor', 'ev-aquino', 4, 64.9, { type: 'new_recruit' }),
  ];
  // Ranks with levels, as in Figma H3.6: three Instructor III → Assistant Professor I, the rest Instructor II → Instructor III.
  applicants.forEach((a) => {
    if (a.id === 'a-santos') return;
    Object.assign(a, ['m-cruz', 'l-dizon', 'r-mendoza'].includes(a.id)
      ? { rank: 'Instructor', rankLevel: 'III', appliedRank: 'Assistant Professor', appliedLevel: 'I' }
      : { rank: 'Instructor', rankLevel: 'II', appliedRank: 'Instructor', appliedLevel: 'III' });
  });
  // Sample employee IDs and orientation dates for the HRMD Applicants table (Figma H3).
  applicants.forEach((a, i) => { a.employeeId = `20${12 + (i % 8)}-0${311 + i * 37}`; a.orientationAt = '2026-11-25'; if (a.progress >= 2) a.cfpAt = '2026-11-24'; if (a.evaluatorId) a.assignedAt = '2026-11-26'; });

  const evaluations = {
    'r-mendoza': { outcome: EVAL.PASS, remarks: 'All documents are complete and verified.', confirmed: true, at: 'Dec 1, 2026 9:30 AM' },
    'j-pascual': { outcome: EVAL.PASS, remarks: 'Complete. Reused Form 14 verified.', confirmed: true, at: 'Dec 1, 2026 10:05 AM' },
    'e-mercado': { outcome: EVAL.PASS, remarks: 'Complete and verified.', confirmed: true, at: 'Nov 30, 2026 3:12 PM' },
    'k-uy': { outcome: EVAL.REV, remarks: 'Teaching load record is missing for one semester.', confirmed: true, at: 'Nov 30, 2026 4:40 PM' },
  };

  // The sample applicants already passed COA and CFP, so those items start as reviewed.
  const reviews = Object.fromEntries(applicants.filter(cfpCleared).map((a) => [a.id, Object.fromEntries(submissionItems(a).filter((i) => i.group !== 'cred').map((i) => [i.id, { status: 'verified', note: '' }]))]));

  return {
    version: 19,
    session: null,
    setup: structuredClone(DEFAULT_SETUP),
    cycle: {
      ay: 'AY 2026–2027',
      orientation: '2026-11-25',
      deadline: '2026-12-15',
      deliberation: '2027-01-27',
      revisionDeadline: '2027-02-01',
    },
    users: [
      { id: 'u-admin', name: 'System Admin', email: 'admin@msunaawan.edu.ph', password: 'admin123', role: 'admin', status: 'active', failed: 0 },
      { id: 'u-hrmd', name: 'HRMD Office', email: 'hrmd@msunaawan.edu.ph', password: 'hrmd123', role: 'hrmd', status: 'active', failed: 0 },
      { id: 'ev-reyes', name: 'J. Reyes', email: 'capp@msunaawan.edu.ph', password: 'evaluator123', role: 'evaluator', status: 'active', failed: 0 },
      { id: 'ev-aquino', name: 'K. Aquino', email: 'k.aquino@msunaawan.edu.ph', password: 'evaluator123', role: 'evaluator', status: 'restricted', failed: 5, restrictedUntil: Date.now() + 60 * 60 * 1000 },
      { id: 'ev-navarro', name: 'S. Navarro', email: 's.navarro@msunaawan.edu.ph', password: 'evaluator123', role: 'evaluator', status: 'active', failed: 0 },
      { id: 'ev-tan', name: 'B. Tan', email: 'b.tan@msunaawan.edu.ph', password: 'evaluator123', role: 'evaluator', status: 'deactivated', failed: 0, deactivatedAt: 'Dec 2, 2026', deactivatedBy: 'System Admin', deactivatedReason: 'Left the institution' },
      { id: 'ev-garcia', name: 'L. Garcia', email: 'l.garcia@msunaawan.edu.ph', password: 'evaluator123', role: 'evaluator', status: 'deactivated', failed: 0, deactivatedAt: 'Nov 14, 2026', deactivatedBy: 'System Admin', deactivatedReason: 'No longer on the panel' },
      { id: 'u-ramos', name: 'P. Ramos', email: 'p.ramos@msunaawan.edu.ph', password: 'applicant123', role: 'applicant', status: 'deactivated', failed: 0, deactivatedAt: 'Oct 3, 2026', deactivatedBy: 'System Admin', deactivatedReason: 'Application withdrawn' },
      { id: 'u-santos', name: 'A. Santos', email: 'applicant@msunaawan.edu.ph', password: 'applicant123', role: 'applicant', status: 'active', failed: 0, applicantId: 'a-santos' },
    ],
    applicants,
    journeys: {
      'a-santos': { coa: null, cfp: null, credentials: [], credsSubmitted: false, draftSaved: false, revisionFile: null, coaDraft: null, cfpDraft: null, borForm: null },
    },
    evaluations,
    reviews,
    comments: {},
    feedback: {},
    notifications: {
      'a-santos': [
        { id: 'n1', text: 'Orientation was held on Nov 25, 2026. Your promotion cycle AY 2026–2027 is open.', at: 'Nov 25, 2026 9:00 AM', read: false },
        { id: 'n2', text: 'Submit your COA first. The next stages open one after another.', at: 'Nov 25, 2026 9:05 AM', read: false },
      ],
    },
    deliberation: {},
    bor: {},
    cfpScreening: {},
    archive: seedArchive(),
    activity: [
      { id: 'a1', at: 'Dec 1, 2026 10:05 AM', text: 'J. Reyes confirmed the evaluation for J. Pascual.' },
      { id: 'a2', at: 'Dec 1, 2026 9:30 AM', text: 'J. Reyes confirmed the evaluation for R. Mendoza.' },
      { id: 'a3', at: 'Nov 30, 2026 4:40 PM', text: 'K. Aquino confirmed the evaluation for K. Uy (For Revision).' },
      { id: 'a4', at: 'Nov 26, 2026 2:15 PM', text: 'HRMD assigned J. Reyes to 5 applicants.' },
      { id: 'a5', at: 'Nov 25, 2026 9:00 AM', text: 'Orientation sent to 12 recorded applicants.' },
    ],
    security: [
      { id: 's1', at: 'Dec 4, 2026 10:42 AM', text: 'K. Aquino was restricted after 5 failed attempts.' },
      { id: 's2', at: 'Dec 3, 2026 4:20 PM', text: 'J. Reyes had a failed log-in attempt (2 of 5).' },
      { id: 's3', at: 'Dec 3, 2026 8:55 AM', text: 'HRMD Office changed the promotion cycle dates.' },
    ],
  };
}
// Rank with its level when the record has one, e.g. "Instructor III" (Figma). Lookups keep using the bare rank.
export const rankOf = (a) => [a.rank, a.rankLevel].filter(Boolean).join(' ');
export const appliedOf = (a) => [a.appliedRank, a.appliedLevel].filter(Boolean).join(' ');