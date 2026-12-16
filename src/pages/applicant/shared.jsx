import { useSession, useStore } from '../../store.jsx';
import { Badge, Banner, Button } from '../../components/ui.jsx';
import { cfpCleared, DELIB } from '../../data/mock.js';
import { isPast } from '../../lib/format.js';

export function useMine() {
  const { state, actions } = useStore();
  const { applicant } = useSession();
  const journey = state.journeys[applicant.id];
  const feedback = state.feedback[applicant.id] || [];
  const open = (prefix) => feedback.some((f) => !f.resolved && f.itemId.startsWith(prefix));
  const p = applicant.progress;
  const cleared = cfpCleared(applicant);
  return {
    state, actions, applicant, journey, feedback, open, p, cleared,
    credsOpen: p >= 2 && cleared,
    closed: isPast(state.cycle.deadline, state.cycle.deadlineTime),
    revClosed: isPast(state.cycle.revisionDeadline, state.cycle.revisionTime),
  };
}

export const STEPS = [
  { n: 1, title: 'Submit your COA', route: '/applicant/coa' },
  { n: 2, title: 'CFP requirements', route: '/applicant/cfp' },
  { n: 3, title: 'Rank credentials', route: '/applicant/credentials' },
  { n: 4, title: 'Evaluation by your CAPP evaluator' },
  { n: 5, title: 'Deliberation' },
  { n: 6, title: 'Final revisions and BOR resolution' },
];

export function stepState(n, p, cleared = p >= 3, outcome = DELIB.REC) {
  if (n === 1) return p >= 1 ? 'Submitted' : 'Not started';
  if (n === 2) return p >= 2 ? 'Submitted' : p === 1 ? 'Not started' : 'Locked';
  if (n === 3) return p >= 3 ? 'Submitted' : p === 2 && cleared ? 'Not started' : 'Locked';
  if (n === 4) return p >= 4 ? 'Complete' : p === 3 ? 'In progress' : 'Locked';
  if (n === 5) return p >= 5 ? 'Done' : p === 4 ? 'Up next' : 'Locked';
  if (p >= 6) return 'Done';
  if (p === 5) return outcome === DELIB.REC ? 'Waiting for BOR' : 'Not needed';
  return 'Locked';
}
export const TONE = { Submitted: 'green', Complete: 'green', Done: 'green', 'Not started': 'yellow', 'In progress': 'blue', 'Up next': 'blue', 'Waiting for BOR': 'blue', 'Not needed': 'gray', Locked: 'gray' };

export function LockedNotice({ text, to = '/applicant/journey' }) {
  return (
    <Banner tone="warn" title="This stage is locked" action={<Button size="sm" to={to}>Go to journey</Button>}>
      {text}
    </Banner>
  );
}

export const STATUS_TONE = { Draft: 'gray', Submitted: 'green', Accepted: 'green', 'For Revision': 'yellow', 'For revision': 'yellow', 'Not submitted': 'red', Closed: 'red', 'In progress': 'blue', Open: 'green', Locked: 'gray' };

// The 3-stage bar at the top of COA, CFP requirements and Credentials.
export function StageBar({ items, current }) {
  return (
    <ol className="stagebar">
      {items.map(([label, st], i) => (
        <li key={label} className={i === current ? 'current' : ''}>
          <span className="step-num">{i + 1}</span>
          <strong>{label}</strong>
          <Badge tone={STATUS_TONE[st] || 'gray'}>{st}</Badge>
        </li>
      ))}
    </ol>
  );
}


// Demo: one earlier BOR-approved evaluation (values from the Figma A23 example). Reuse and Credential History both read it.
export const PAST_EVALUATION = {
  ay: 'AY 2019–2020', rank: 'Assistant Professor', number: 'No. 112, s. 2019', date: '2019-06-30',
  items: [
    { reuseId: 'f2', title: 'Form 2 · Previous ISRP', criterion: 'education', points: 20 },
    { reuseId: 'f3', title: 'Form 3 · Previous evaluation', criterion: 'experience', points: 6 },
    { reuseId: 'f14', title: 'Form 14', criterion: 'productivity', points: 10 },
  ],
};