import { useState } from 'react';
import { EVAL, OUTCOME_TONE } from '../../data/outcomes.js';
import { Badge, Button, Empty, Notice, PageHeader, Stat } from '../../components/ui.jsx';
import { computedRank, fmt } from '../../lib/points.js';
import { downloadCsv } from '../../lib/format.js';
import { useEv } from './shared.jsx';

export function Summary() {
  const { state, user, mine } = useEv();
  const [show, setShow] = useState(false);
  const [exported, setExported] = useState(false);
  const rows = mine.filter((a) => state.evaluations[a.id]?.confirmed);
  const rec = rows.filter((a) => state.evaluations[a.id].outcome === EVAL.PASS).length;
  function exportIt() {
    downloadCsv('cappis-evaluation-summary.csv', [
      ['Applicant', 'Department', 'Rank applied for', 'Total points', 'Computed rank', 'Outcome', 'Remarks'],
      ...rows.map((a) => [a.name, a.college, a.appliedRank, fmt(a.points), computedRank(a.points, state.setup), state.evaluations[a.id].outcome, state.evaluations[a.id].remarks]),
    ]);
    setExported(true);
  }
  return (
    <>
      <PageHeader title="Summary & Export" sub={`Confirmed evaluations by ${user.name}.`} actions={<><Button variant="secondary" disabled={!rows.length} onClick={() => setShow(true)}>Generate summary</Button><Button disabled={!rows.length} onClick={exportIt}>Export to Excel</Button></>} />
      {show && (
        <div className="grid grid-3"><Stat label="Confirmed" value={rows.length} /><Stat label="Passed" value={rec} tone="green" /><Stat label="For Revision or Not Passed" value={rows.length - rec} tone="yellow" /></div>
      )}
      {rows.length === 0 ? <Empty title="Nothing to export yet">Confirm an evaluation to see it here.</Empty> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Applicant</th><th>Department</th><th className="num">Points</th><th>Computed rank</th><th>Outcome</th></tr></thead>
          <tbody>{rows.map((a) => <tr key={a.id}><td>{a.name}</td><td>{a.college}</td><td className="num">{fmt(a.points)}</td><td>{computedRank(a.points, state.setup)}</td><td><Badge tone={OUTCOME_TONE[state.evaluations[a.id].outcome] || 'gray'}>{state.evaluations[a.id].outcome}</Badge></td></tr>)}</tbody>
        </table></div>
      )}
      <p className="small muted">The export is a .csv file that opens in Excel.</p>
      {exported && <Notice title="Summary exported" label="Done" onClose={() => setExported(false)}>The evaluation summary was saved as a .csv file that opens in Excel.</Notice>}
    </>
  );
}