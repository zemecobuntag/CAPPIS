import { useState } from 'react';
import { EVAL, OUTCOME_TONE } from '../../data/outcomes.js';
import { useNavigate } from 'react-router-dom';
import { BackLink, Badge, Banner, Button, Card, Confirm, Empty, KV, Notice, PageHeader, Textarea } from '../../components/ui.jsx';
import { computePoints, computedRank, fmt, sumRaw } from '../../lib/points.js';
import { reviewSummary } from '../../lib/items.js';
import { useTarget, NotFoundApplicant } from './shared.jsx';

export function Outcome() {
  const t = useTarget();
  const nav = useNavigate();
  const ev = t.evaluation;
  const [outcome, setOutcome] = useState(ev?.outcome || '');
  const [remarks, setRemarks] = useState(ev?.remarks || '');
  const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  if (!t.applicant || t.applicant.progress < 2) return <NotFoundApplicant />;
  if (t.applicant.progress < 3) return <><BackLink to={`/evaluator/applicant/${t.id}`}>{t.applicant.name}</BackLink><Empty title="Credentials not submitted yet">You can record the outcome after the applicant submits rank credentials.</Empty></>;
  const a = t.applicant;
  const sum = reviewSummary(t.items, t.reviews);
  const live = !!t.journey;
  const pts = live ? computePoints(sumRaw(t.journey.credentials), a.appliedRank, t.state.setup) : null;
  const total = live ? pts.total : a.points;

  function ask() {
    if (!outcome) return setErr('Choose Passed, For Revision or Not Passed.');
    if (outcome === EVAL.PASS && (sum.pending > 0 || sum.flagged > 0)) return setErr('Verify every document before choosing Passed. Use For Revision if something needs correction.');
    if (outcome !== EVAL.PASS && !remarks.trim()) return setErr('Add remarks that explain this outcome.');
    setErr('');
    setConfirm(true);
  }
  return (
    <>
      <BackLink to={`/evaluator/applicant/${t.id}`}>{a.name}</BackLink>
      <PageHeader title="Points & Outcome" sub={a.name} />
      {!t.isMine && <Banner tone="warn" title="View only">Only the assigned evaluator can record the outcome.</Banner>}
      <Card title="Points">
        {live ? (
          <div className="table-wrap"><table>
            <thead><tr><th>Criterion</th><th className="num">Raw</th><th className="num">Weight</th><th className="num">Points</th></tr></thead>
            <tbody>
              {pts.rows.map((r) => <tr key={r.key}><td>{r.label}</td><td className="num">{fmt(r.raw)}</td><td className="num">{r.weight}</td><td className="num">{fmt(r.weighted)}</td></tr>)}
              <tr><td colSpan="3">Base points ({a.appliedRank})</td><td className="num">{fmt(pts.base)}</td></tr>
              <tr className="total"><td colSpan="3">Total points</td><td className="num">{fmt(pts.total)}</td></tr>
            </tbody>
          </table></div>
        ) : <KV items={[['Total points (submitted ISRP)', fmt(total)]]} />}
        <KV items={[['Computed rank', computedRank(total, t.state.setup)], ['Documents verified', `${sum.verified} of ${sum.total}`], ['Flagged', String(sum.flagged)]]} />
      </Card>
      {ev?.confirmed ? (
        <Card title="Confirmed outcome">
          <div className="row"><Badge tone={OUTCOME_TONE[ev.outcome] || 'gray'}>{ev.outcome}</Badge><span className="small muted">{ev.at}</span></div>
          <p>{ev.remarks}</p>
          <p className="small muted">Only HRMD can change the outcome now, with a logged reason.</p>
        </Card>
      ) : (
        <Card title="Outcome">
          <fieldset style={{ border: 0, padding: 0, margin: 0 }} disabled={!t.isMine}>
            <div className="radio-row">
              {[EVAL.PASS, EVAL.REV, EVAL.FAIL].map((v) => <label key={v}><input type="radio" name="outcome" checked={outcome === v} onChange={() => { setOutcome(v); setErr(''); }} />{v}</label>)}
            </div>
            <Textarea label="Remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} hint="Required for For Revision and Not Passed." />
          </fieldset>
          {err && <Banner tone="error">{err}</Banner>}
          {t.isMine && <Button onClick={ask}>Confirm evaluation</Button>}
        </Card>
      )}
      {confirm && (
        <Confirm title="Confirm this evaluation?" confirmLabel="Confirm evaluation" onCancel={() => setConfirm(false)} onConfirm={() => { t.actions.confirmEvaluation(t.id, { outcome, remarks: remarks.trim() }, t.user.name); setConfirm(false); setDone(true); }}>
          {a.name} · {outcome}. After the evaluation is confirmed, only HRMD can change the outcome, with a logged reason.
        </Confirm>
      )}
      {done && <Notice title="Evaluation confirmed" label="Done" onClose={() => nav('/evaluator/summary')}>{a.name}’s evaluation is now in Summary & Export.</Notice>}
    </>
  );
}