import { useState } from 'react';
import { BackLink, Badge, Banner, Button, Card, KV, Notice, Textarea } from '../../components/ui.jsx';
import { reviewSummary } from '../../lib/items.js';
import { daysLeft, downloadCsv, fmtDate } from '../../lib/format.js';
import { fmt } from '../../lib/points.js';
import { cfpCleared } from '../../data/mock.js';
import { useTarget, docStatus, stepOf, NotFoundApplicant } from './shared.jsx';

// Figma "Applicant Record" · numbered steps COA, CFP, Credentials, then the outcome.
export function Record() {
  const t = useTarget();
  const [comment, setComment] = useState(null);
  const [saved, setSaved] = useState(false);
  const [exported, setExported] = useState(false);
  if (!t.applicant || t.applicant.progress < 2) return <NotFoundApplicant />;
  const a = t.applicant;
  const text = comment ?? t.state.comments[a.id] ?? '';
  const group = (g) => reviewSummary(t.items.filter((i) => i.group === g), t.reviews);
  const cfp = group('cfp');
  const cred = group('cred');
  const s = stepOf(a, t.state);
  const openFb = (t.state.feedback[a.id] || []).filter((f) => !f.resolved).length;
  const d = t.state.cycle.deliberation;
  const steps = [
    { n: 1, title: 'COA', sub: 'Uploaded', g: 'coa', to: `/evaluator/coa-cfp/${a.id}` },
    { n: 2, title: 'CFP', sub: cfpCleared(a) ? 'CFP outcome recorded: Passed' : `${cfp.verified + cfp.flagged} of ${cfp.total} items reviewed`, g: 'cfp', to: `/evaluator/coa-cfp/${a.id}` },
    { n: 3, title: 'Credentials', sub: a.progress < 3 ? 'Waiting for the applicant to submit' : `${cred.verified + cred.flagged} of ${cred.total} items reviewed`, g: 'cred', to: `/evaluator/credentials/${a.id}`, locked: a.progress < 3 },
  ];
  function exportIt() {
    downloadCsv(`cappis-${a.id}-record.csv`, [
      ['Applicant', 'Item', 'File', 'Finding', 'Note'],
      ...t.items.map((i) => [a.name, i.label, i.file, t.reviews[i.id]?.status || 'Not reviewed', t.reviews[i.id]?.note || '']),
    ]);
    setExported(true);
  }
  return (
    <>
      <BackLink to="/evaluator/assigned">Applicant Record</BackLink>
      {!t.isMine && <Banner tone="warn" title="View only">You are viewing another evaluator&apos;s applicant. Only the assigned evaluator can record findings.</Banner>}
      {t.isMine && t.evaluation?.confirmed && <Banner tone="success" title="Evaluation confirmed">Only HRMD can change the outcome now.</Banner>}
      <Card>
        <div className="row-between">
          <div><h2 style={{ margin: 0 }}>{a.name}</h2><p className="small muted">{a.college} · {a.rank}, applying for {a.appliedRank}</p></div>
          <div className="row">
            <div style={{ textAlign: 'right' }}><span className="small muted">Deliberation date</span><br /><strong>{fmtDate(d)} · {daysLeft(d)} days left</strong></div>
            <Button variant="secondary" onClick={exportIt}>Export to Excel</Button>
          </div>
        </div>
      </Card>
      {steps.map((st) => {
        const [label, tone] = docStatus(a, t.state, st.g);
        const todo = tone === 'blue';
        return (
          <Card key={st.n}>
            <div className="steps-card">
              <span className="step-num">{st.n}</span>
              <div className="grow"><strong>{st.title}</strong><p className="small muted">{st.sub}</p></div>
              <Badge tone={tone}>{label}</Badge>
              {st.locked ? <Button variant="secondary" disabled>Evaluate</Button>
                : <Button variant={todo && t.isMine ? 'primary' : 'secondary'} to={st.to}>{!t.isMine ? 'View' : label === 'Resubmitted' ? 'Re-check' : todo ? (st.g === 'cred' ? 'Evaluate' : 'Continue') : 'View'}</Button>}
            </div>
          </Card>
        );
      })}
      <Card title="Summary">
        <KV items={[
          ['Computed points', a.progress >= 3 ? fmt(a.points) : 'Pending credentials evaluation'],
          ['Evaluation outcome', t.evaluation?.confirmed ? t.evaluation.outcome : 'Pending'],
          ['Requested revisions', openFb ? `${openFb} open` : 'None sent yet'],
        ]} />
      </Card>
      <Card>
        <div className="row-between">
          <div><strong>Evaluation outcome</strong><p className="small muted">Available after COA, CFP and credentials are evaluated.</p></div>
          <Button disabled={!t.isMine || (s.key !== 'ready' && !t.evaluation?.confirmed)} to={s.key === 'ready' || t.evaluation?.confirmed ? `/evaluator/outcome/${a.id}` : undefined}>Record evaluation outcome</Button>
        </div>
      </Card>
      <Card title="Comment">
        <Textarea label="Comment for this applicant" value={text} disabled={t.locked} onChange={(e) => { setComment(e.target.value); setSaved(false); }} hint="Visible to you and HRMD." />
        {!t.locked && <div className="row"><Button variant="secondary" onClick={() => { t.actions.setComment(a.id, text); setSaved(true); }}>Save comment</Button>{saved && <span className="small muted">Comment saved.</span>}</div>}
      </Card>
      {exported && <Notice title="Record exported" label="Done" onClose={() => setExported(false)}>{a.name}&apos;s record was saved as a .csv file that opens in Excel.</Notice>}
    </>
  );
}