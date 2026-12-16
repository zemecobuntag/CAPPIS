import { Link, useParams } from 'react-router-dom';
import { useSession, useStore } from '../../store.jsx';
import { Badge, Button, Card, Empty } from '../../components/ui.jsx';
import { activeApplicants } from '../../data/mock.js';
import { reviewSummary, submissionItems } from '../../lib/items.js';
import { daysLeft, fmtDate } from '../../lib/format.js';

export function useEv() {
  const { state, actions } = useStore();
  const { user } = useSession();
  const open = activeApplicants(state).filter((a) => a.progress >= 2);
  const mine = open.filter((a) => a.evaluatorId === user.id);
  return { state, actions, user, mine, others: open.filter((a) => a.evaluatorId !== user.id && a.progress <= 3) };
}

export const statusTone = (a) => (a.progress >= 4 ? 'green' : 'blue');

// Where an applicant stands for this evaluator. Drives the dashboard counts and the list badges.
export function stepOf(a, state) {
  const sum = reviewSummary(submissionItems(a, state.journeys[a.id]), state.reviews[a.id]);
  const step = a.progress >= 3 ? 'Credentials' : 'COA & CFP';
  if (state.evaluations[a.id]?.confirmed) return { step, key: 'done', label: 'Confirmed', tone: 'green' };
  if ((state.feedback[a.id] || []).some((f) => !f.resolved)) return { step, key: 'waiting', label: 'Waiting on applicant', tone: 'yellow' };
  if (sum.flagged > 0) return { step, key: 'recheck', label: 'Resubmitted', tone: 'blue' };
  if (sum.pending > 0 || a.progress < 3) return { step, key: 'check', label: 'To check', tone: 'blue' };
  return { step, key: 'ready', label: 'Ready to confirm', tone: 'green' };
}

export function DelibCard({ done, total }) {
  const { state } = useStore();
  const d = state.cycle.deliberation;
  return (
    <Card>
      <div className="row-between"><span className="small muted">Deliberation date</span><span className="small muted">{done} of {total} applicants completed</span></div>
      <p className="rank-big" style={{ margin: '4px 0 0' }}>{fmtDate(d)} · {daysLeft(d)} days left</p>
    </Card>
  );
}

export function ApplicantTable({ list, to = (a) => `/evaluator/applicant/${a.id}` }) {
  const { state } = useStore();
  return (
    <div className="table-wrap"><table>
      <thead><tr><th>Applicant</th><th>Rank applied for</th><th>Step</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>{list.map((a) => { const s = stepOf(a, state); return (
        <tr key={a.id}>
          <td><strong>{a.name}</strong><br /><span className="small muted">{a.college}</span></td>
          <td>{a.rank} → {a.appliedRank}</td>
          <td>{s.step}</td>
          <td><Badge tone={s.tone}>{s.label}</Badge></td>
          <td><Link to={to(a)}>Open</Link></td>
        </tr>
      ); })}</tbody>
    </table></div>
  );
}

export function useTarget() {
  const { id } = useParams();
  const ctx = useEv();
  const applicant = ctx.state.applicants.find((a) => a.id === id);
  const journey = ctx.state.journeys[id];
  const evaluation = ctx.state.evaluations[id];
  const isMine = applicant?.evaluatorId === ctx.user.id;
  const locked = !isMine || !!evaluation?.confirmed;
  const items = applicant ? submissionItems(applicant, journey) : [];
  const reviews = ctx.state.reviews[id] || {};
  return { ...ctx, id, applicant, journey, evaluation, isMine, locked, items, reviews };
}

export const NotFoundApplicant = () => (
  <Empty title="Applicant not found" action={<Button to="/evaluator/assigned">Back to assigned applicants</Button>}>This record does not exist or is not open for evaluation.</Empty>
);