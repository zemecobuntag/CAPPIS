import { Badge, Banner, Button, Card, Empty, KV, PageHeader } from '../../components/ui.jsx';
import { computePoints, fmt, sumRaw } from '../../lib/points.js';
import { statusOf, STAGES } from '../../data/mock.js';
import { fmtDate } from '../../lib/format.js';
import { useMine } from './shared.jsx';

export function Status() {
  const { state, applicant, journey, p, cleared } = useMine();
  const ev = state.users.find((u) => u.id === applicant.evaluatorId);
  const pts = computePoints(sumRaw(journey.credentials), applicant.appliedRank, state.setup);
  return (
    <>
      <PageHeader title="Application Status" sub={`Promotion cycle ${state.cycle.ay}`} />
      <Card>
        <KV items={[
          ['Current stage', STAGES[p]],
          ['Status', statusOf(applicant, state)],
          ['Evaluator', ev ? ev.name : 'Not assigned yet'],
          ['Rank applied for', applicant.appliedRank],
          ['Total points', journey.credentials.length ? fmt(pts.total) : 'Not computed yet'],
          ['Submission deadline', fmtDate(state.cycle.deadline)],
        ]} />
      </Card>
      {p === 2 && !ev && <Banner>Your CFP requirements are in. HRMD is assigning an evaluator to evaluate them.</Banner>}
      {p === 2 && ev && !cleared && <Banner>{ev.name} is evaluating your CFP requirements. Credentials open after a Passed CFP outcome.</Banner>}
      {p === 3 && !ev && <Banner>Your submission is in. HRMD is assigning an evaluator.</Banner>}
    </>
  );
}

export function Feedback() {
  const { feedback } = useMine();
  return (
    <>
      <PageHeader title="Feedback & Corrections" sub="Corrections your evaluator asked for." />
      {feedback.length === 0 ? (
        <Empty title="No feedback yet">Your evaluator has not requested any corrections.</Empty>
      ) : (
        <div className="list">
          {feedback.map((f) => (
            <div className="item" key={f.id}>
              <div className="item-main">
                <strong>{f.label}</strong>
                <p>{f.note}</p>
                <p className="small muted">{f.from} · {f.at}</p>
              </div>
              <div className="stack">
                <Badge tone={f.resolved ? 'green' : f.kind === 'invalid' ? 'red' : 'yellow'}>{f.resolved ? 'Resolved' : f.kind === 'invalid' ? 'Not Verified' : 'Revision needed'}</Badge>
                {!f.resolved && <Button size="sm" to={f.itemId.startsWith('coa') ? '/applicant/coa' : f.itemId.startsWith('cfp') ? '/applicant/cfp' : '/applicant/credentials'}>Fix now</Button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
