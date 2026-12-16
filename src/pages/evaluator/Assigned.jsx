import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Badge, Card, Empty, PageHeader, Skeleton, Stat, Tabs, useLoading } from '../../components/ui.jsx';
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
        <Stat label="Resubmitted, needs re-check" value={n('recheck')} tone="yellow" />
        <Stat label="Ready to confirm" value={n('ready')} tone="green" />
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
                <td><Link to={`/evaluator/applicant/${a.id}`}>Open</Link></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <p style={{ textAlign: 'center', margin: '12px 0 0' }}><Link to="/evaluator/assigned">View all {mine.length} applicants →</Link></p>
      </Card>
      <Card><div className="row-between"><span className="muted">Other open applicants · {others.length} · view only</span><Link to="/evaluator/assigned?tab=other">View</Link></div></Card>
    </>
  );
}

export function Assigned() {
  const { state, mine, others } = useEv();
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get('tab') === 'other' ? 'other' : 'mine');
  const loading = useLoading();
  const list = tab === 'mine' ? mine : others;
  return (
    <>
      <DelibCard done={mine.filter((a) => state.evaluations[a.id]?.confirmed).length} total={mine.length} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'mine', label: 'Assigned to me', count: mine.length }, { value: 'other', label: 'Other open', count: others.length }]} />
      {loading ? <Skeleton rows={3} /> : list.length === 0 ? (
        <Empty title={tab === 'mine' ? 'No assigned applicants' : 'No other open applicants'}>
          {tab === 'mine' ? 'HRMD has not assigned applicants to you yet.' : 'Applicants assigned to other evaluators appear here while their evaluation is open.'}
        </Empty>
      ) : <ApplicantTable list={list} />}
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