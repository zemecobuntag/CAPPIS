import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSession, useStore } from '../../store.jsx';
import { Badge, Banner, BackLink, Button, Card, Empty, Input, KV, Modal, PageHeader } from '../../components/ui.jsx';
import { fmt } from '../../lib/points.js';
import { fmtDate } from '../../lib/format.js';
import { QUARTERS, QUARTER_LABEL, archiveYears, countOutcomes, finalOutcome, matchesName, quarterOf } from '../../data/archive.js';
import { BOR, OUTCOME_TONE } from '../../data/outcomes.js';

// Records Archive, shared by HRMD (keeper) and CAPP evaluators (read-only).
// Year > Quarter > Applicants > Record. SRS FR-HRM-10, FR-EVL-10, NFR-REL-01.


function useArchive() {
  const { state } = useStore();
  const { user } = useSession();
  const base = user.role === 'hrmd' ? '/hrmd/archive' : '/evaluator/archive';
  const readOnlyNote = user.role === 'hrmd'
    ? 'Completed applications kept by HRMD.'
    : 'Read-only for CAPP evaluators.';
  return { archive: state.archive || [], base, readOnlyNote, current: quarterOf(state.cycle.deadline) };
}

function Crumbs({ base, year, quarter, name }) {
  return (
    <p className="small muted crumbs">
      <Link to={base}>Records Archive</Link>
      {year && <> › {quarter ? <Link to={`${base}/${year}`}>{year}</Link> : year}</>}
      {quarter && <> › {name ? <Link to={`${base}/${year}/${quarter}`}>{quarter}</Link> : quarter}</>}
      {name && <> › {name}</>}
    </p>
  );
}

function Search({ label, value, onChange }) {
  return <Input label={label} placeholder="Type an applicant name" value={value} onChange={(e) => onChange(e.target.value)} />;
}

function RecordCard({ r, base, showPeriod }) {
  return (
    <Card>
      <div className="row-between"><h3>{r.name}</h3><Badge tone={OUTCOME_TONE[finalOutcome(r)] || 'gray'}>{finalOutcome(r)}</Badge></div>
      <KV items={[
        ['Rank applied', r.appliedRank],
        ...(showPeriod ? [['Cycle', `${r.year} · ${r.quarter}`]] : []),
        ['Evaluator', r.evaluator],
        r.bor ? ['BOR resolution', r.bor.number] : ['Next step', r.nextStep || 'None'],
      ]} />
      <Button variant="secondary" to={`${base}/record/${r.id}`}>View record</Button>
    </Card>
  );
}

function Results({ list, base }) {
  if (list.length === 0) return <Empty title="No matching applicants">Check the spelling, or search in another year.</Empty>;
  return <div className="grid grid-2">{list.map((r) => <RecordCard key={r.id} r={r} base={base} showPeriod />)}</div>;
}

export function Years() {
  const { archive, base, readOnlyNote, current } = useArchive();
  const [q, setQ] = useState('');
  const years = archiveYears(archive);
  if (!years.includes(current.year)) years.unshift(current.year);
  return (
    <>
      <PageHeader title="Records Archive" sub={`${readOnlyNote} Open a year, then a quarter, to see its applicants.`} />
      <Search label="Search all years by name" value={q} onChange={setQ} />
      {q.trim() ? <Results list={archive.filter((r) => matchesName(r, q))} base={base} /> : (
        <>
          <p className="small muted">{years.length} year{years.length === 1 ? '' : 's'}</p>
          <div className="grid grid-3">
            {years.map((y) => {
              const recs = archive.filter((r) => r.year === y);
              const c = countOutcomes(recs);
              return (
                <Card key={y}>
                  <div className="row-between"><h3>{y}</h3><Badge tone={y === current.year ? 'blue' : 'gray'}>{y === current.year ? 'Current year' : 'Closed'}</Badge></div>
                  <KV items={[['Quarters with records', String(new Set(recs.map((r) => r.quarter)).size)], ['Applications', String(c.total)], ['BOR approved', String(c.approved)], ['For correction', String(c.forCorrection)]]} />
                  <Button variant="secondary" to={`${base}/${y}`}>Open {y}</Button>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

export function Quarters() {
  const { archive, base, current } = useArchive();
  const { year } = useParams();
  const y = Number(year);
  const [q, setQ] = useState('');
  const inYear = archive.filter((r) => r.year === y);
  if (!Number.isInteger(y) || (inYear.length === 0 && y !== current.year)) {
    return <Empty title="Year not found" action={<Button to={base}>Back to Records Archive</Button>}>There are no archived applications for this year.</Empty>;
  }
  return (
    <>
      <BackLink to={base}>Records Archive</BackLink>
      <PageHeader title="Records Archive" />
      <Crumbs base={base} year={y} />
      <Search label={`Search in ${y} by name`} value={q} onChange={setQ} />
      {q.trim() ? <Results list={inYear.filter((r) => matchesName(r, q))} base={base} /> : (
        <>
          <p className="small muted">4 quarters in {y}</p>
          <div className="grid grid-2">
            {[...QUARTERS].reverse().map((qt) => {
              const recs = inYear.filter((r) => r.quarter === qt);
              const c = countOutcomes(recs);
              const isCurrent = y === current.year && qt === current.quarter;
              const closed = recs[0]?.closedAt;
              return (
                <Card key={qt}>
                  <div className="row-between"><h3>{qt} · {QUARTER_LABEL[qt]}</h3><Badge tone={isCurrent && !recs.length ? 'blue' : 'gray'}>{isCurrent && !recs.length ? 'Current cycle' : recs.length ? 'Closed' : 'No records'}</Badge></div>
                  <KV items={[['Applications', String(c.total)], ['BOR approved', String(c.approved)], ['For correction', String(c.forCorrection)], ['Cycle closed', closed ? fmtDate(closed) : 'Not yet']]} />
                  <Button variant="secondary" to={`${base}/${y}/${qt}`}>Open {qt}</Button>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

export function Applicants() {
  const { archive, base } = useArchive();
  const { year, quarter } = useParams();
  const y = Number(year);
  const [q, setQ] = useState('');
  if (!QUARTERS.includes(quarter)) return <Empty title="Quarter not found" action={<Button to={`${base}/${year}`}>Back to {year}</Button>}>Use Q1, Q2, Q3 or Q4.</Empty>;
  const recs = archive.filter((r) => r.year === y && r.quarter === quarter);
  const list = recs.filter((r) => matchesName(r, q));
  return (
    <>
      <BackLink to={`${base}/${y}`}>{y}</BackLink>
      <PageHeader title="Records Archive" />
      <Crumbs base={base} year={y} quarter={quarter} />
      <Search label={`Search in ${y} › ${quarter}`} value={q} onChange={setQ} />
      <p className="small muted">{list.length} archived application{list.length === 1 ? '' : 's'} · {y} › {quarter}</p>
      {recs.length === 0 ? (
        <Empty title="No archived applications">Applications appear here after HRMD closes the {y} › {quarter} cycle.</Empty>
      ) : list.length === 0 ? (
        <Empty title="No matching applicants">Check the spelling of the name.</Empty>
      ) : (
        <div className="table-wrap soft wrap"><table>
          <thead><tr><th>Applicant</th><th>Rank applied for</th><th>Cycle</th><th>Files</th><th className="num">Points</th><th>Outcome</th><th>Remarks</th></tr></thead>
          <tbody>{list.map((r) => (
            <tr key={r.id}>
              <td><strong>{r.name}</strong><br /><span className="small muted">{r.college}</span></td>
              <td>{r.appliedRank}</td>
              <td>{r.year} · {r.quarter}</td>
              <td><span className="row">{['COA', 'CFP', 'Credentials'].map((f) => <Button key={f} size="sm" variant="secondary" to={`${base}/record/${r.id}`}>{f}</Button>)}</span></td>
              <td className="num">{r.points.toFixed(3)}</td>
              <td><Badge tone={OUTCOME_TONE[finalOutcome(r)] || 'gray'}>{finalOutcome(r)}</Badge></td>
              <td className="small">{r.nextStep || (r.bor ? r.bor.number : 'Requirements complete')}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  );
}

export function RecordView() {
  const { archive, base } = useArchive();
  const { user } = useSession();
  const { id } = useParams();
  const [viewing, setViewing] = useState(null);
  const r = archive.find((x) => x.id === id);
  if (!r) return <Empty title="Record not found" action={<Button to={base}>Back to Records Archive</Button>}>This archived record does not exist.</Empty>;
  return (
    <>
      <BackLink to={`${base}/${r.year}/${r.quarter}`}>{r.year} › {r.quarter}</BackLink>
      <PageHeader title="Archived Record" />
      <Crumbs base={base} year={r.year} quarter={r.quarter} name={r.name} />
      <Banner>{user.role === 'hrmd' ? 'This record is archived and read-only. HRMD keeps it for retrieval in later cycles, and every view is logged.' : 'This record is archived. Evaluators can view it but cannot change it, and every view is logged.'}</Banner>
      <div className="grid grid-3">
        <Card title="Applicant">
          <KV items={[['Name', r.name], ['Department', r.college], ['Rank applied', r.appliedRank], ['Cycle', `${r.year} · ${r.quarter}`], ['Evaluator', r.evaluator]]} />
        </Card>
        <Card title="Documents">
          <div className="list">
            {r.docs.map((d) => (
              <div className="archive-doc" key={d.label}>
                <div className="row-between"><strong>{d.label}</strong><Badge tone={d.status === 'Verified' ? 'green' : 'yellow'}>{d.status}</Badge></div>
                <div className="row-between"><span className="small muted">{d.file || 'File name not recorded'}</span><Button size="sm" variant="secondary" onClick={() => setViewing(d)} aria-label={`View ${d.label}`}>View</Button></div>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Final outcome">
          <KV items={[
            ['Total points', fmt(r.points)],
            ['Evaluator outcome', r.evalOutcome],
            ['Deliberation', r.outcome],
            ...(r.bor ? [['BOR decision', r.bor.decision || BOR.YES], ['BOR resolution', r.bor.number], ['Resolution date', fmtDate(r.bor.date)]] : [['Next step', r.nextStep || 'None']]),
            ['Cycle closed', fmtDate(r.closedAt)],
          ]} />
        </Card>
      </div>
      {viewing && (
        <Modal title="Document view" onClose={() => setViewing(null)} actions={<Button onClick={() => setViewing(null)}>Close</Button>}>
          <strong>{viewing.label}</strong>
          <p>File: {viewing.file || 'Not recorded'}</p>
          <p>Finding: {viewing.status}</p>
          <p className="small">Archived copy, view only. Preview is not available in this demo; a real deployment would show the stored file here.</p>
        </Modal>
      )}
      <Button variant="ghost" to={`${base}/${r.year}/${r.quarter}`}>Back to {r.year} › {r.quarter}</Button>
    </>
  );
}