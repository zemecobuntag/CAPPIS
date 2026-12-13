import { Badge, Banner, Button, Card, KV, PageHeader } from '../../components/ui.jsx';
import { fmtDate, isPast } from '../../lib/format.js';
import { useMine } from './shared.jsx';

const daysLeft = (iso) => Math.max(0, Math.ceil((new Date(`${iso}T23:59:59`) - new Date()) / 86400000));
const short = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export function Dashboard() {
  const { state, applicant, p, cleared, closed } = useMine();
  const c = state.cycle;
  const stops = [['Orientation', c.orientation], ['Submission', c.deadline], ['Deliberation', c.deliberation], ['Revision', c.revisionDeadline]];
  const current = stops.findIndex(([, d]) => !isPast(d));
  const stages = [
    { label: 'COA', sub: '(Certificate of Authenticity)', to: '/applicant/coa', done: p >= 1, open: true },
    { label: 'CFP requirements', sub: 'Complete the COA first', to: '/applicant/cfp', done: p >= 2, open: p >= 1 },
    { label: 'Credentials (seven ISRP criteria)', sub: 'Complete CFP requirements first', to: '/applicant/credentials', done: p >= 3, open: p >= 2 && cleared },
  ];
  const doneCount = stages.filter((s) => s.done).length;
  const next = stages.find((s) => !s.done && s.open);
  return (
    <>
      <PageHeader title="Dashboard" />
      {!closed && next && (
        <Banner tone="warn">
          Submission is open until {short(c.deadline)} • {daysLeft(c.deadline)} days left. Start with your {next.label.split(' (')[0]}
        </Banner>
      )}
      <Card title="Cycle Timeline">
        <ol className="timeline">
          {stops.map(([label, d], i) => (
            <li key={label} className={i < current || current === -1 ? 'done' : i === current ? 'current' : ''}>
              <strong>{label}</strong>
              <span className="small muted">{short(d)}</span>
            </li>
          ))}
        </ol>
      </Card>
      <div className="grid grid-2">
        <Card title="Promotion cycle">
          <KV items={[
            ['Cycle', c.ay],
            ['Orientation notification', fmtDate(c.orientation)],
            ['Submission deadline', fmtDate(c.deadline)],
            ['Deliberation date', fmtDate(c.deliberation)],
            ['Revision deadline', fmtDate(c.revisionDeadline)],
            ['Current rank', applicant.rank],
            ['Rank applied for', applicant.appliedRank],
          ]} />
        </Card>
        <Card title="What to submit">
          <p className="small muted">For {applicant.appliedRank} · {doneCount} of 3 complete</p>
          <div className="list">
            {stages.map((s) => (
              <div className="row-between" key={s.label}>
                <div><strong>{s.label}</strong><p className="small muted">{s.sub}</p></div>
                <Badge tone={s.done ? 'green' : s.open ? 'green' : 'gray'}>{s.done ? 'Submitted' : s.open ? 'Open' : 'Locked'}</Badge>
              </div>
            ))}
          </div>
          {next ? <Button to={next.to}>Continue to {next.label.split(' (')[0]}</Button> : <Button variant="secondary" to="/applicant/status">View application status</Button>}
        </Card>
      </div>
    </>
  );
}