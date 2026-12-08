import { useParams } from 'react-router-dom';
import { useSession, useStore } from '../../store.jsx';
import { Badge, Button, Empty } from '../../components/ui.jsx';
import { STAGES, statusOf, activeApplicants } from '../../data/mock.js';
import { submissionItems } from '../../lib/items.js';

export function useEv() {
  const { state, actions } = useStore();
  const { user } = useSession();
  const open = activeApplicants(state).filter((a) => a.progress >= 2);
  const mine = open.filter((a) => a.evaluatorId === user.id);
  return { state, actions, user, mine, others: open.filter((a) => a.evaluatorId !== user.id && a.progress <= 3) };
}

export const statusTone = (a) => (a.progress >= 4 ? 'green' : 'blue');

export function ApplicantCard({ a, to, label = 'Open record' }) {
  const { state } = useStore();
  return (
    <div className="item">
      <div className="item-main">
        <strong>{a.name}</strong>
        <span className="small muted">{a.college}</span>
        <span className="small muted">Stage: {a.progress === 2 ? 'CFP evaluation' : STAGES[Math.min(a.progress, 3)]}</span>
      </div>
      <Badge tone={statusTone(a)}>{statusOf(a, state)}</Badge>
      <Button size="sm" variant="secondary" to={to}>{label}</Button>
    </div>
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
  <Empty title="Applicant not found" action={<Button to="/evaluator">Back to assigned applicants</Button>}>This record does not exist or is not open for evaluation.</Empty>
);
