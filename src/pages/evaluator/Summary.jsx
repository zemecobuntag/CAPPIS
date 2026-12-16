import { useState } from 'react';
import { EVAL } from '../../data/outcomes.js';
import { Badge, Button, Card, Empty, Notice, PageHeader, Stat } from '../../components/ui.jsx';
import { computedRank, fmt } from '../../lib/points.js';
import { downloadCsv } from '../../lib/format.js';
import { useEv } from './shared.jsx';

// Figma E5 · Summary & Export.
export function Summary() {
  const { state, mine } = useEv();
  const [show, setShow] = useState(false);
  const [exported, setExported] = useState(false);
  const done = (a) => !!state.evaluations[a.id]?.confirmed;
  const open = (a) => (state.feedback[a.id] || []).filter((f) => !f.resolved).length;
  const comment = (a) => (open(a) ? `${open(a)} revision${open(a) > 1 ? 's' : ''} open` : 'No open comments');
  const confirmed = mine.filter(done);
  const passed = confirmed.filter((a) => state.evaluations[a.id].outcome === EVAL.PASS).length;
  function exportIt() {
    downloadCsv('cappis-evaluation-summary.csv', [
      ['Applicant', 'Department', 'Rank applied for', 'Total points', 'Computed rank', 'Evaluation', 'Outcome', 'Remarks', 'Comments'],
      ...mine.map((a) => [a.name, a.college, a.appliedRank, fmt(a.points), computedRank(a.points, state.setup), done(a) ? 'Complete' : 'In progress', state.evaluations[a.id]?.outcome || '', state.evaluations[a.id]?.remarks || '', comment(a)]),
    ]);
    setExported(true);
  }
  return (
    <>
      <PageHeader title="Summary & Export" sub="Generate the evaluation summary and export it to Excel for the deliberation presentation." />
      {show && <div className="grid grid-3"><Stat label="Confirmed" value={confirmed.length} /><Stat label="Passed" value={passed} tone="soft-green" /><Stat label="For Revision or Not Passed" value={confirmed.length - passed} tone="soft-yellow" /></div>}
      <Card title="Evaluation summary">
        {mine.length === 0 ? <Empty title="Nothing to summarize yet">HRMD has not assigned applicants to you yet.</Empty> : (
          <div className="table-wrap soft"><table>
            <thead><tr><th>Applicant</th><th>Rank applied</th><th className="num">Total points</th><th>Evaluation</th><th>Comments</th></tr></thead>
            <tbody>{mine.map((a) => (
              <tr key={a.id}>
                <td>{a.name}</td>
                <td>{a.appliedRank}</td>
                <td className="num">{fmt(a.points)}</td>
                <td><Badge tone={done(a) ? 'green' : 'yellow'}>{done(a) ? 'Complete' : 'In progress'}</Badge></td>
                <td>{comment(a)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <Button variant="secondary" disabled={!mine.length} onClick={() => setShow(true)}>Generate summary</Button>
          <Button disabled={!mine.length} onClick={exportIt}>Export to Excel</Button>
        </div>
      </Card>
      <p className="small muted">The export is a .csv file that opens in Excel.</p>
      {exported && <Notice title="Summary exported" label="Done" onClose={() => setExported(false)}>The evaluation summary was saved as a .csv file that opens in Excel.</Notice>}
    </>
  );
}