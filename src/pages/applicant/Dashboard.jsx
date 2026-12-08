import { Link } from 'react-router-dom';
import { Badge, Banner, Button, Card, KV, PageHeader } from '../../components/ui.jsx';
import { statusOf } from '../../data/mock.js';
import { fmtDate } from '../../lib/format.js';
import { useMine } from './shared.jsx';

export function Dashboard() {
  const { state, applicant, p, cleared } = useMine();
  const c = state.cycle;
  const notes = (state.notifications[applicant.id] || []).slice(0, 3);
  const next =
    p === 0 ? ['Submit your COA to start.', '/applicant/coa'] :
    p === 1 ? ['Submit your CFP requirements next.', '/applicant/cfp'] :
    p === 2 && !cleared ? ['Your evaluator is evaluating your CFP requirements.', '/applicant/status'] :
    p === 2 ? ['Add and submit your rank credentials.', '/applicant/credentials'] :
    p === 3 ? ['Your submission is with the evaluator.', '/applicant/status'] :
    ['Check your outcome and notices.', '/applicant/outcome'];
  return (
    <>
      <PageHeader title={`Welcome, ${applicant.name}`} sub={`Promotion cycle ${c.ay}`} />
      <Banner title="Next step" action={<Button size="sm" to={next[1]}>Open</Button>}>{next[0]}</Banner>
      <div className="grid grid-2">
        <Card title="Cycle dates">
          <KV items={[
            ['Orientation', fmtDate(c.orientation)],
            ['Submission deadline', fmtDate(c.deadline)],
            ['Deliberation', fmtDate(c.deliberation)],
            ['Revision deadline', fmtDate(c.revisionDeadline)],
            ['Rank applied for', applicant.appliedRank],
            ['Status', statusOf(applicant, state)],
          ]} />
        </Card>
        <Card title="What you need to pass">
          <div className="list">
            {[['COA', 1], ['CFP requirements', 2], ['Rank credentials', 3]].map(([label, n]) => (
              <div className="row-between" key={label}>
                <span>{label}</span>
                <Badge tone={p >= n ? 'green' : 'yellow'}>{p >= n ? 'Submitted' : 'Pending'}</Badge>
              </div>
            ))}
          </div>
          <Button variant="secondary" to="/applicant/journey">Open my journey</Button>
        </Card>
      </div>
      <Card title="Notifications" action={<Link to="/applicant/notifications">View all notifications</Link>}>
        {notes.length === 0 ? <p className="muted">No notifications yet.</p> : (
          <div className="list">
            {notes.map((n) => (
              <div key={n.id}><p>{n.text}</p><p className="small muted">{n.at}</p></div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
