import { useStore } from '../../store.jsx';
import { OUTCOME_TONE } from '../../data/outcomes.js';
import { Badge, Button, Empty, PageHeader } from '../../components/ui.jsx';
import { computedRank, fmt } from '../../lib/points.js';
import { downloadCsv } from '../../lib/format.js';
import { evName } from './shared.jsx';
import { activeApplicants } from '../../data/mock.js';

export function Summary() {
  const { state } = useStore();
  const rows = activeApplicants(state).filter((a) => state.evaluations[a.id]?.confirmed);
  function exportIt() {
    downloadCsv('cappis-all-evaluations.csv', [
      ['Applicant', 'Department', 'Evaluator', 'Total points', 'Computed rank', 'Evaluator outcome', 'Deliberation'],
      ...rows.map((a) => [a.name, a.college, evName(state, a.evaluatorId), fmt(a.points), computedRank(a.points, state.setup), state.evaluations[a.id].outcome, state.deliberation[a.id]?.outcome || 'Pending']),
    ]);
  }
  return (
    <>
      <PageHeader title="Evaluation Summary" sub="Confirmed evaluations across all evaluators." actions={<Button disabled={!rows.length} onClick={exportIt}>Export to Excel</Button>} />
      {rows.length === 0 ? <Empty title="No confirmed evaluations yet">They appear here after evaluators confirm.</Empty> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Applicant</th><th>Evaluator</th><th className="num">Points</th><th>Computed rank</th><th>Evaluator outcome</th><th>Deliberation</th></tr></thead>
          <tbody>{rows.map((a) => <tr key={a.id}><td>{a.name}</td><td>{evName(state, a.evaluatorId)}</td><td className="num">{fmt(a.points)}</td><td>{computedRank(a.points, state.setup)}</td><td><Badge tone={OUTCOME_TONE[state.evaluations[a.id].outcome] || 'gray'}>{state.evaluations[a.id].outcome}</Badge></td><td>{state.deliberation[a.id]?.outcome || 'Pending'}</td></tr>)}</tbody>
        </table></div>
      )}
    </>
  );
}
