import { useState } from 'react';
import { Empty, PageHeader, Skeleton, Tabs, useLoading } from '../../components/ui.jsx';
import { useEv, ApplicantCard } from './shared.jsx';

export function Assigned() {
  const { mine, others } = useEv();
  const [tab, setTab] = useState('mine');
  const loading = useLoading();
  const list = tab === 'mine' ? mine : others;
  return (
    <>
      <PageHeader title="Assigned Applicants" sub="Open a record to review documents and record findings." />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'mine', label: 'Assigned to me', count: mine.length }, { value: 'other', label: 'Other open', count: others.length }]} />
      {loading ? <Skeleton rows={3} /> : list.length === 0 ? (
        <Empty title={tab === 'mine' ? 'No assigned applicants' : 'No other open applicants'}>
          {tab === 'mine' ? 'HRMD has not assigned applicants to you yet.' : 'Applicants assigned to other evaluators appear here while their evaluation is open.'}
        </Empty>
      ) : (
        <div className="list">{list.map((a) => <ApplicantCard key={a.id} a={a} to={`/evaluator/applicant/${a.id}`} />)}</div>
      )}
    </>
  );
}

export function Pick({ to, title, filter = () => true }) {
  const { mine: all } = useEv();
  const mine = all.filter(filter);
  const loading = useLoading(300);
  return (
    <>
      <PageHeader title={title} sub="Choose an applicant." />
      {loading ? <Skeleton rows={3} /> : mine.length === 0 ? (
        <Empty title="No assigned applicants">HRMD has not assigned applicants to you yet.</Empty>
      ) : (
        <div className="list">{mine.map((a) => <ApplicantCard key={a.id} a={a} to={`/evaluator/${to}/${a.id}`} label="Select" />)}</div>
      )}
    </>
  );
}
