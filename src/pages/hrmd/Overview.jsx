import { Link } from 'react-router-dom';
import { useStore } from '../../store.jsx';
import { Badge, Banner, Button, Card, Empty, KV, PageHeader, Skeleton, Stat, useLoading } from '../../components/ui.jsx';
import { STAGES, statusOf, activeApplicants } from '../../data/mock.js';
import { fmtDate } from '../../lib/format.js';
import { evName } from './shared.jsx';

export function Dashboard() {
  const { state } = useStore();
  const a = activeApplicants(state);
  const waiting = a.filter((x) => (x.progress === 2 || x.progress === 3) && !x.evaluatorId).length;
  const prog = a.filter((x) => (x.progress === 2 || x.progress === 3) && x.evaluatorId).length;
  const ready = a.filter((x) => x.progress === 4).length;
  const inactive = a.filter((x) => !x.activated).length;
  const c = state.cycle;
  return (
    <>
      <PageHeader title="HRMD Dashboard" sub={`Promotion cycle ${c.ay}`} />
      <div className="grid grid-4">
        <Stat label="Recorded applicants" value={a.length} />
        <Stat label="Waiting for evaluator" value={waiting} tone="yellow" />
        <Stat label="Evaluation in progress" value={prog} />
        <Stat label="Ready for deliberation" value={ready} tone="green" />
      </div>
      {inactive > 0 && <Banner tone="warn" title={`${inactive} applicant${inactive > 1 ? 's have' : ' has'} not activated an account`} action={<Button size="sm" to="/hrmd/applicants">Review</Button>}>Use Resend link on the Applicants page.</Banner>}
      <div className="grid grid-2">
        <Card title="Cycle dates" action={<Link to="/hrmd/cycle">Edit</Link>}>
          <KV items={[['Orientation', fmtDate(c.orientation)], ['Submission deadline', fmtDate(c.deadline)], ['Deliberation', fmtDate(c.deliberation)], ['Revision deadline', fmtDate(c.revisionDeadline)]]} />
        </Card>
        <Card title="Recent activity" action={<Link to="/hrmd/activity">View all</Link>}>
          <div className="list">{state.activity.slice(0, 5).map((x) => <div key={x.id}><p>{x.text}</p><p className="small muted">{x.at}</p></div>)}</div>
        </Card>
      </div>
    </>
  );
}

export function Monitor() {
  const { state } = useStore();
  const loading = useLoading(300);
  const a = activeApplicants(state);
  const n = (k) => a.filter((x) => x.progress >= k).length;
  return (
    <>
      <PageHeader title="Monitor Applications" sub="Where every applicant stands." />
      <div className="grid grid-3">
        <Stat label="Recorded" value={a.length} />
        <Stat label="COA submitted" value={n(1)} />
        <Stat label="CFP submitted" value={n(2)} />
        <Stat label="Credentials submitted" value={n(3)} />
        <Stat label="Evaluation complete" value={n(4)} tone="green" />
        <Stat label="BOR resolution recorded" value={n(6)} tone="green" />
      </div>
      {loading ? <Skeleton rows={4} /> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Applicant</th><th>Department</th><th>Stage</th><th>Status</th><th>Evaluator</th></tr></thead>
          <tbody>{a.map((x) => <tr key={x.id}><td>{x.name}</td><td>{x.college}</td><td>{STAGES[x.progress]}</td><td><Badge tone={x.progress >= 4 ? 'green' : x.progress >= 2 ? 'blue' : 'gray'}>{statusOf(x, state)}</Badge></td><td>{evName(state, x.evaluatorId)}</td></tr>)}</tbody>
        </table></div>
      )}
    </>
  );
}

export function Activity() {
  const { state } = useStore();
  return (
    <>
      <PageHeader title="Activity Log" sub="Latest actions across the system." />
      {state.activity.length === 0 ? <Empty title="No activity yet">Actions are logged here as they happen.</Empty> : (
        <div className="list">{state.activity.map((x) => <div className="item" key={x.id}><div className="item-main"><p>{x.text}</p></div><span className="small muted">{x.at}</span></div>)}</div>
      )}
    </>
  );
}
