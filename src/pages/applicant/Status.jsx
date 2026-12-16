import { Badge, Banner, Button, Card, Empty, KV, PageHeader } from '../../components/ui.jsx';
import { statusOf, rankOf, appliedOf } from '../../data/mock.js';
import { fmtDate, fmtDeadline } from '../../lib/format.js';
import { useMine } from './shared.jsx';

const FLOW = ['Draft', 'Submitted', 'Under Evaluation', 'For Revision', 'Deliberated', 'BOR Decision Recorded'];
const MEANING = [
  ['Draft', 'Saved but not submitted'],
  ['Submitted', 'Sent before the deadline'],
  ['Under Evaluation', 'An evaluator is reviewing it'],
  ['For Revision', 'A correction was requested'],
  ['Deliberated', 'The committee has deliberated'],
  ['BOR Decision Recorded', 'The BOR decision is on file'],
];
const RESULT_TONE = { Accepted: 'green', 'Needs correction': 'yellow', 'Under evaluation': 'blue', Submitted: 'green', 'Not submitted': 'gray' };

// A18 · Application status
export function Status() {
  const { state, applicant, p, cleared, open } = useMine();
  const status = statusOf(applicant, state);
  const at = FLOW.indexOf(status);
  const ev = state.users.find((u) => u.id === applicant.evaluatorId);
  const evaluation = state.evaluations[applicant.id];
  const c = state.cycle;
  const result = (n, prefix) =>
    p < n ? 'Not submitted' : open(prefix) ? 'Needs correction'
      : n === 2 && cleared ? 'Accepted'
        : n === 3 && evaluation?.confirmed ? evaluation.outcome
          : ev ? 'Under evaluation' : 'Submitted';
  const stages = [['COA', 1, 'coa'], ['CFP requirements', 2, 'cfp'], ['Credentials', 3, 'cred']];
  const activity = state.activity.filter((a) => a.text.includes(applicant.name)).slice(0, 6);
  const now =
    status === 'Draft' ? 'Your application is not submitted yet. Submit your COA, CFP requirements and credentials before the deadline.'
      : status === 'For Revision' ? 'An evaluator asked for a correction. Fix it under Corrections and resubmit before the revision deadline.'
        : status === 'Deliberated' ? 'The committee has deliberated. Check Outcome for the result and any final revisions.'
          : status === 'BOR Decision Recorded' ? 'The BOR decision is recorded. Your application is complete.'
            : 'Your documents are with the evaluator. If they request a correction, your status changes to For Revision and you will see it under Corrections.';
  return (
    <>
      <PageHeader title="Application status" sub={`Track where your application is in the ${c.ay} cycle`} actions={<Badge tone="blue">{status}</Badge>} />
      <Card title="Application status">
        <p className="small muted">{c.ay} · {rankOf(applicant)} → {appliedOf(applicant)}</p>
        <ol className="timeline timeline-6">
          {FLOW.map((label, i) => (
            <li key={label} className={i < at ? 'done' : i === at ? 'current' : ''}>
              <strong>{label}</strong>
              <span className="small muted">{label === 'Deliberated' ? fmtDate(c.deliberation) : label === 'BOR Decision Recorded' ? 'After BOR meeting' : ''}</span>
            </li>
          ))}
        </ol>
      </Card>
      <div className="journey">
        <section className="stack">
          <Card title="By stage">
            <div className="table-wrap wrap">
              <table>
                <thead><tr><th>Stage</th><th>Evaluator</th><th>Result</th></tr></thead>
                <tbody>
                  {stages.map(([label, n, prefix]) => {
                    const r = result(n, prefix);
                    return (
                      <tr key={label}>
                        <td><strong>{label}</strong></td>
                        <td>{p >= n && ev ? ev.name : '—'}</td>
                        <td><Badge tone={RESULT_TONE[r] || 'blue'}>{r}</Badge></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
          <Card title="Activity">
            <p className="small muted">From the Process Activity Log</p>
            {activity.length === 0 ? <p className="muted">No activity yet.</p> : (
              <ul className="activity">
                {activity.map((a) => <li key={a.id}>{a.text}<br /><span className="small muted">{a.at}</span></li>)}
              </ul>
            )}
          </Card>
        </section>
        <aside className="stack">
          <Card title="What happens now">
            <p className="small">{now}</p>
            <KV items={[['Deliberation', fmtDate(c.deliberation)], ['Revision deadline', fmtDeadline(c.revisionDeadline, c.revisionTime)]]} />
          </Card>
          <Card title="What the statuses mean">
            <dl className="meanings">
              {MEANING.map(([t, d]) => <div key={t}><dt>{t}</dt><dd className="small muted">{d}</dd></div>)}
            </dl>
          </Card>
        </aside>
      </div>
    </>
  );
}

const STAGE_OF = (id) => (id.startsWith('coa') ? ['COA', '/applicant/coa'] : id.startsWith('cfp') ? ['CFP requirements', '/applicant/cfp'] : ['Credentials', '/applicant/credentials']);

// A19 · Evaluator feedback and corrections
export function Feedback() {
  const { state, applicant, feedback } = useMine();
  const openOnes = feedback.filter((f) => !f.resolved);
  const status = statusOf(applicant, state);
  const deadline = fmtDeadline(state.cycle.revisionDeadline, state.cycle.revisionTime);
  return (
    <>
      <PageHeader title="Evaluator feedback and corrections" sub="Requested corrections from your evaluators" actions={<Badge tone={status === 'For Revision' ? 'yellow' : 'blue'}>{status}</Badge>} />
      {state.deliberation[applicant.id]?.corrections && (
        <Banner title="The committee asked for final revisions" action={<Button size="sm" to="/applicant/revisions">Open final revisions</Button>}>Submit them by {fmtDeadline(state.deliberation[applicant.id].revisionDeadline || state.cycle.revisionDeadline, state.cycle.revisionTime)}.</Banner>
      )}
      {openOnes.length > 0 && (
        <Banner tone="warn" title={`${openOnes.length} correction${openOnes.length > 1 ? 's are' : ' is'} waiting for you · resubmit by ${deadline}`}>Fix each item, then resubmit the stage it belongs to.</Banner>
      )}
      <div className="journey">
        <section className="stack">
          {feedback.length === 0 ? (
            <Empty title="No corrections yet">Your evaluator has not requested any corrections.</Empty>
          ) : feedback.map((f) => {
            const [stage, to] = STAGE_OF(f.itemId);
            return (
              <Card key={f.id} className={f.resolved ? '' : 'card-fix'}>
                <div className="row-between">
                  <div>
                    <strong>{stage} · {f.label}</strong>
                    <p className="small muted">{f.from}, CAPP evaluator · {f.at}</p>
                  </div>
                  <Badge tone={f.resolved ? 'green' : f.kind === 'invalid' ? 'red' : 'yellow'}>{f.resolved ? 'Resolved' : f.kind === 'invalid' ? 'Not Verified' : 'Needs correction'}</Badge>
                </div>
                <p className="quote">&quot;{f.note}&quot;</p>
                {f.resolved ? <p className="small ok-text">You resubmitted this item.</p> : (
                  <div className="row-between">
                    <span className="small muted">Resubmit by {deadline}</span>
                    <Button size="sm" to={to}>Fix in {stage}</Button>
                  </div>
                )}
              </Card>
            );
          })}
        </section>
        <aside className="stack">
          <Card title="Summary">
            <KV items={[
              ['Open corrections', openOnes.length],
              ['Resolved', feedback.length - openOnes.length],
              ['Revision deadline', deadline],
              ['Status', status],
            ]} />
          </Card>
          <Card title="Who can see this">
            <p className="small">Only you, the evaluator who wrote the feedback, and HRMD can see it.</p>
          </Card>
        </aside>
      </div>
    </>
  );
}