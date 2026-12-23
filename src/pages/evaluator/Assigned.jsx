import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Badge, Card, Empty, PageHeader, Skeleton, Stat, Tabs, useLoading } from '../../components/ui.jsx';
import { EVAL } from '../../data/outcomes.js';
import { fmt } from '../../lib/points.js';
import { useEv, stepOf, DelibCard, ApplicantTable } from './shared.jsx';

export function Dashboard() {
  const { state, mine, others } = useEv();
  const rows = mine.map((a) => ({ a, s: stepOf(a, state) }));
  const n = (k) => rows.filter((r) => r.s.key === k).length;
  const attention = [...rows.filter((r) => r.s.key === 'recheck'), ...rows.filter((r) => r.s.key === 'check')].slice(0, 3);
  return (
    <>
      <DelibCard done={n('done')} total={mine.length} />
      <div className="grid grid-4">
        <Stat label="To check" value={n('check')} />
        <Stat label="Resubmitted, needs re-check" value={n('recheck')} tone="soft-yellow" />
        <Stat label="Ready to confirm" value={n('ready')} tone="soft-green" />
        <Stat label="Waiting on applicant" value={n('waiting')} />
      </div>
      <Card title="Needs attention first">
        {attention.length === 0 ? <p className="muted">Nothing needs your attention right now.</p> : (
          <div className="table-wrap plain"><table>
            <thead><tr><th>Applicant</th><th>Step</th><th>Status</th><th /></tr></thead>
            <tbody>{attention.map(({ a, s }) => (
              <tr key={a.id}>
                <td><strong>{a.name}</strong><br /><span className="small muted">{a.college}</span></td>
                <td>{s.step}</td>
                <td><Badge tone={s.tone}>{s.label}</Badge></td>
                <td><Link className="link-plain" to={`/evaluator/applicant/${a.id}`}>Open</Link></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <p style={{ textAlign: 'center', margin: '12px 0 0' }}><Link className="link-plain" to="/evaluator/assigned">View all {mine.length} applicants →</Link></p>
      </Card>
      <Card><div className="row-between"><span className="muted">Other open applicants · {others.length} · view only</span><Link className="link-plain" to="/evaluator/assigned?tab=other">View</Link></div></Card>
    </>
  );
}

const CHIPS = [['all', 'All'], ['check', 'To check'], ['recheck', 'Resubmitted'], ['ready', 'Ready to confirm'], ['waiting', 'Waiting on applicant']];

// Also the first screen of Evaluate COA & CFP: `to` is where Open goes.
export function Assigned({ to }) {
  const { state, mine, others } = useEv();
  const [params, setParams] = useSearchParams();
  const other = params.get('tab') === 'other';
  const [chip, setChip] = useState('all');
  const [outcome, setOutcome] = useState('');
  const [q, setQ] = useState('');
  const loading = useLoading();
  const rows = (other ? others : mine).map((a) => ({ a, s: stepOf(a, state) }));
  const count = (k) => (k === 'all' ? rows.length : rows.filter((r) => r.s.key === k).length);
  const list = rows.filter((r) => (chip === 'all' || r.s.key === chip) && (!outcome || state.evaluations[r.a.id]?.outcome === outcome) && r.a.name.toLowerCase().includes(q.trim().toLowerCase())).map((r) => r.a);
  return (
    <>
      <DelibCard done={mine.filter((a) => state.evaluations[a.id]?.confirmed).length} total={mine.length} />
      <Tabs value={other ? 'other' : 'mine'} onChange={(v) => { setParams(v === 'other' ? { tab: 'other' } : {}); setChip('all'); }} tabs={[{ value: 'mine', label: 'Assigned to me', count: mine.length }, { value: 'other', label: 'Other open', count: others.length }]} />
      {other && <p className="small muted">Other open applicants · view only.</p>}
      <div className="row-between">
        <div className="chips" role="group" aria-label="Filter by status">
          {CHIPS.map(([k, l]) => <button key={k} type="button" className={`chip${chip === k ? ' on' : ''}`} aria-pressed={chip === k} onClick={() => setChip(k)}>{l} {count(k)}</button>)}
        </div>
        <div className="row">
          <select className="filter-input" aria-label="Filter by outcome" value={outcome} onChange={(e) => setOutcome(e.target.value)}>
            <option value="">All outcomes</option>
            {[EVAL.PASS, EVAL.REV, EVAL.FAIL].map((o) => <option key={o}>{o}</option>)}
          </select>
          <input className="filter-input" type="search" aria-label="Search applicant" placeholder="Search applicant" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      {loading ? <Skeleton rows={3} /> : list.length === 0 ? (
        <Empty title={rows.length ? 'No applicants match' : other ? 'No other open applicants' : 'No assigned applicants'}>
          {rows.length ? 'Try another filter or search.' : other ? 'Applicants assigned to other evaluators appear here while their evaluation is open.' : 'HRMD has not assigned applicants to you yet.'}
        </Empty>
      ) : <ApplicantTable list={list} to={to} />}
    </>
  );
}

export function Pick({ to, title, filter = () => true }) {
  const { state, mine: all } = useEv();
  const mine = all.filter(filter);
  const loading = useLoading(300);
  return (
    <>
      <PageHeader title={title} sub="Choose an applicant." />
      <DelibCard done={all.filter((a) => state.evaluations[a.id]?.confirmed).length} total={all.length} />
      {loading ? <Skeleton rows={3} /> : mine.length === 0 ? (
        <Empty title="No assigned applicants">HRMD has not assigned applicants to you yet.</Empty>
      ) : <ApplicantTable list={mine} to={(a) => `/evaluator/${to}/${a.id}`} />}
    </>
  );
}
// Figma "Points & Outcome · Landing": who is ready for an outcome.
export function OutcomeList() {
  const { state, mine } = useEv();
  const [chip, setChip] = useState('all');
  const loading = useLoading(300);
  const rows = mine.map((a) => {
    const s = stepOf(a, state);
    const ev = state.evaluations[a.id];
    const key = s.key === 'done' ? 'confirmed' : s.key === 'ready' ? 'ready' : 'not';
    const label = s.key === 'done' ? 'Confirmed' : ev?.outcome ? 'Outcome recorded' : s.key === 'ready' ? 'Ready to record' : s.key === 'waiting' ? 'Waiting on applicant' : `${s.step} in review`;
    return { a, key, label, tone: key === 'not' ? 'gray' : key === 'confirmed' ? 'green' : 'blue' };
  });
  const count = (k) => (k === 'all' ? rows.length : rows.filter((r) => r.key === k).length);
  const list = rows.filter((r) => chip === 'all' || r.key === chip);
  const chips = [['all', 'All'], ['ready', 'Ready to record'], ['not', 'Not ready'], ['confirmed', 'Confirmed']];
  return (
    <>
      <DelibCard done={count('confirmed')} total={mine.length} />
      <div className="chips" role="group" aria-label="Filter by status">
        {chips.map(([k, l]) => <button key={k} type="button" className={`chip${chip === k ? ' on' : ''}`} aria-pressed={chip === k} onClick={() => setChip(k)}>{l} {count(k)}</button>)}
      </div>
      {loading ? <Skeleton rows={3} /> : list.length === 0 ? <Empty title="No applicants here">Try another filter.</Empty> : (
        <div className="table-wrap soft"><table>
          <thead><tr><th>Applicant</th><th>Rank applied for</th><th>Computed points</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{list.map(({ a, key, label, tone }) => (
            <tr key={a.id}>
              <td><strong>{a.name}</strong><br /><span className="small muted">{a.college}</span></td>
              <td>{a.rank} → {a.appliedRank}</td>
              <td>{key === 'not' ? '—' : fmt(a.points)}</td>
              <td><Badge tone={tone}>{label}</Badge></td>
              <td>{key === 'not' ? <span className="muted">Not ready</span> : <Link className="link-strong" to={`/evaluator/outcome/${a.id}`}>{key === 'confirmed' ? 'View' : label === 'Outcome recorded' ? 'Confirm evaluation' : 'Record outcome'}</Link>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  );
}