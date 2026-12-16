import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../store.jsx';
import { Badge, Banner, Button, Card, Empty, KV, PageHeader, Skeleton, Stat, useLoading } from '../../components/ui.jsx';
import { STAGES, statusOf, activeApplicants } from '../../data/mock.js';
import { fmtDate } from '../../lib/format.js';
import { describe } from '../../lib/activity.js';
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
          <thead><tr><th>Applicant</th><th>College</th><th>Stage</th><th>Status</th><th>Evaluator</th></tr></thead>
          <tbody>{a.map((x) => <tr key={x.id}><td>{x.name}</td><td>{x.college}</td><td>{STAGES[x.progress]}</td><td><Badge tone={x.progress >= 4 ? 'green' : x.progress >= 2 ? 'blue' : 'gray'}>{statusOf(x, state)}</Badge></td><td>{evName(state, x.evaluatorId)}</td></tr>)}</tbody>
        </table></div>
      )}
    </>
  );
}

// Who did it, read from the start of the log sentence (HRMD lines, evaluators or applicants).
function actorOf(state, x) {
  const { text } = x;
  if (x.detail || /^The system administrator/.test(text)) return { who: 'System Administrator', role: 'Admin', rest: text.replace(/^The system administrator /, '') };
  if (/^(HRMD|Orientation|Activation)/.test(text)) return { who: 'HRMD Office', role: 'HRMD', rest: text.replace(/^HRMD /, '') };
  const ev = state.users.find((u) => u.name && text.startsWith(`${u.name} `));
  if (ev) return { who: ev.name, role: ev.role === 'evaluator' ? 'Evaluator' : ev.role === 'admin' ? 'Admin' : 'HRMD', rest: text.slice(ev.name.length + 1) };
  const ap = state.applicants.find((a) => text.startsWith(`${a.name} `));
  if (ap) return { who: ap.name, role: 'Applicant', rest: text.slice(ap.name.length + 1) };
  return { who: 'System', role: '', rest: text };
}

// Entries logged before cycles were stamped belong to the first demo cycle.
const SEED_AY = 'AY 2026–2027';
const dayOf = (at) => { const d = new Date(at); return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function Activity() {
  const { state } = useStore();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('All users');
  const [action, setAction] = useState('All actions');
  const [period, setPeriod] = useState('current');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const cur = state.cycle.ay;
  const rows = state.activity.map((x) => { const r = { ...x, ...actorOf(state, x), cycle: x.ay || SEED_AY, day: dayOf(x.at) }; return { ...r, ...describe(r) }; });
  const actionsList = ['All actions', ...new Set(rows.map((x) => x.action))];
  const past = [...new Set(rows.map((x) => x.cycle))].filter((a) => a !== cur);
  const inPeriod = (x) => (period === 'all' ? true
    : period === 'current' ? x.cycle === cur
      : period === 'custom' ? (!from || x.day >= from) && (!to || x.day <= to)
        : x.cycle === period);
  const list = rows.filter((x) => inPeriod(x) && (role === 'All users' || x.role === role) && (action === 'All actions' || x.action === action) && `${x.who} ${x.text}`.toLowerCase().includes(q.trim().toLowerCase()));
  const total = rows.filter(inPeriod).length;
  return (
    <>
      <PageHeader title="Activity Log" sub="Read-only record of promotion-process actions. Entries cannot be edited or deleted." />
      <div className="row">
        <input className="filter-input" style={{ width: 260 }} type="search" aria-label="Search applicant, record or user" placeholder="Search applicant, record or user" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="filter-input" aria-label="Filter by user" value={role} onChange={(e) => setRole(e.target.value)}>{['All users', 'HRMD', 'Evaluator', 'Applicant'].map((r) => <option key={r}>{r}</option>)}</select>
        <select className="filter-input" aria-label="Filter by action" value={action} onChange={(e) => setAction(e.target.value)}>{actionsList.map((r) => <option key={r}>{r}</option>)}</select>
        <span className="small muted">Period</span>
        <select className="filter-input" style={{ width: 260 }} aria-label="Period" value={period} onChange={(e) => setPeriod(e.target.value)}>
          <option value="current">Current cycle ({cur})</option>
          {past.map((a) => <option key={a} value={a}>{a} (closed)</option>)}
          <option value="all">All time</option>
          <option value="custom">Custom range</option>
        </select>
        <Badge tone="blue">Read-only</Badge>
      </div>
      {period === 'custom' && (
        <div className="row">
          <label className="row small">From <input className="filter-input" type="date" aria-label="From" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="row small">To <input className="filter-input" type="date" aria-label="To" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
      )}
      {period !== 'current' && period !== 'all' && period !== 'custom' && <Banner>Viewing <strong>{period}</strong> · Closed · read-only. Setup changes and registrations outside any cycle are included.</Banner>}
      {list.length === 0 ? <Empty title="No entries">{period === 'custom' ? 'No actions were logged in this date range.' : 'No actions match these filters.'}</Empty> : (
        <div className="table-wrap soft wrap"><table>
          <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Record affected</th><th>Before → After</th><th>Cycle</th></tr></thead>
          <tbody>{list.map((x) => <tr key={x.id}><td>{x.at}</td><td><strong>{x.who}</strong>{x.role && <><br /><span className="small muted">{x.role}</span></>}</td><td>{x.action}</td><td>{x.record}</td><td className="pre-line">{x.change}</td><td>{x.cycle}</td></tr>)}</tbody>
        </table></div>
      )}
      <p className="small muted">Showing {list.length === total ? `all ${total}` : `${list.length} of ${total}`} entries</p>
    </>
  );
}