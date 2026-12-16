import { useState } from 'react';
import { EVAL, OUTCOME_TONE } from '../../data/outcomes.js';
import { useNavigate } from 'react-router-dom';
import { BackLink, Badge, Banner, Button, Card, Confirm, Empty, KV, Notice, PageHeader, Textarea } from '../../components/ui.jsx';
import { computePoints, computedRank, fmt, sumRaw } from '../../lib/points.js';
import { reviewSummary } from '../../lib/items.js';
import { useTarget, NotFoundApplicant } from './shared.jsx';

// Figma E7 (Points and outcome) then E4 (Confirm Evaluation).
export function Outcome() {
  const t = useTarget();
  const nav = useNavigate();
  const ev = t.evaluation;
  const [step, setStep] = useState(ev && !ev.confirmed && ev.outcome ? 'confirm' : 'record');
  const [outcome, setOutcome] = useState(ev?.outcome || '');
  const [remarks, setRemarks] = useState(ev?.remarks || '');
  const [err, setErr] = useState('');
  const [ask, setAsk] = useState(null);
  const [done, setDone] = useState(null);
  if (!t.applicant || t.applicant.progress < 2) return <NotFoundApplicant />;
  if (t.applicant.progress < 3) return <><BackLink to={`/evaluator/applicant/${t.id}`}>{t.applicant.name}</BackLink><Empty title="Credentials not submitted yet">You can record the outcome after the applicant submits rank credentials.</Empty></>;
  const a = t.applicant;
  const sum = reviewSummary(t.items, t.reviews);
  const live = !!t.journey;
  const pts = live ? computePoints(sumRaw(t.journey.credentials), a.appliedRank, t.state.setup) : null;
  const total = live ? pts.total : a.points;
  const fb = t.state.feedback[a.id] || [];
  const openFb = fb.filter((f) => !f.resolved).length;

  function record() {
    if (!outcome) return setErr('Choose Passed, For Revision or Not Passed.');
    if (outcome === EVAL.PASS && (sum.pending > 0 || sum.flagged > 0)) return setErr('Verify every document before choosing Passed. Use For Revision if something needs correction.');
    if (outcome !== EVAL.PASS && !remarks.trim()) return setErr('State what the applicant must fix. This is sent to the applicant.');
    setErr('');
    setAsk('record');
  }

  if (ev?.confirmed) {
    return (
      <>
        <BackLink to={`/evaluator/applicant/${t.id}`}>{a.name}</BackLink>
        <PageHeader title="Points and outcome" sub={a.name} />
        <Card title="Confirmed outcome">
          <div className="row"><Badge tone={OUTCOME_TONE[ev.outcome] || 'gray'}>{ev.outcome}</Badge><span className="small muted">{ev.at}</span></div>
          <p>{ev.remarks}</p>
          <p className="small muted">Only HRMD can change the outcome now, with a logged reason.</p>
        </Card>
        {done && <Notice title="Evaluation confirmed" label="Done" onClose={() => nav('/evaluator/summary')}>{a.name}&apos;s evaluation is now in Summary &amp; Export.</Notice>}
      </>
    );
  }

  if (step === 'confirm') {
    const rows = ['coa', 'cfp', 'cred'].map((g) => {
      const items = t.items.filter((i) => i.group === g);
      const s = reviewSummary(items, t.reviews);
      const asked = fb.filter((f) => f.itemId.startsWith(g));
      return { g, label: { coa: 'COA', cfp: 'CFP requirements', cred: 'Credentials' }[g], recorded: s.pending === 0, asked: asked.length, open: asked.filter((f) => !f.resolved).length };
    });
    return (
      <>
        <BackLink to={`/evaluator/applicant/${t.id}`}>{a.name}</BackLink>
        <PageHeader title="Confirm Evaluation" sub="Confirm only after the applicant has complied with every revision request." />
        <Card title="Evaluation checklist">
          <div className="table-wrap soft"><table>
            <thead><tr><th>Item</th><th>Findings recorded</th><th>Revision requests</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.g}>
                <td>{r.label}</td>
                <td><Badge tone={r.recorded ? 'green' : 'yellow'}>{r.recorded ? 'Yes' : 'Not yet'}</Badge></td>
                <td><Badge tone={r.open ? 'yellow' : r.asked ? 'green' : 'gray'}>{r.open ? `${r.open} open` : r.asked ? 'Complied' : 'None'}</Badge></td>
              </tr>
            ))}
              <tr><td>Recorded outcome</td><td colSpan="2"><Badge tone={OUTCOME_TONE[ev.outcome] || 'gray'}>{ev.outcome}</Badge> <span className="small muted">{ev.remarks}</span></td></tr>
            </tbody>
          </table></div>
        </Card>
        <Banner>Once confirmed, the application moves on to the evaluation summary for the deliberation.</Banner>
        {openFb > 0 && <Banner tone="warn" title="Revision requests are still open">Wait for the applicant to comply before confirming.</Banner>}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <Button variant="ghost" onClick={() => setStep('record')}>Back</Button>
          {t.isMine && <Button disabled={openFb > 0} onClick={() => setAsk('confirm')}>Confirm evaluation complete</Button>}
        </div>
        {ask === 'confirm' && (
          <Confirm title="Confirm this evaluation?" confirmLabel="Confirm evaluation" onCancel={() => setAsk(null)} onConfirm={() => { t.actions.confirmEvaluation(t.id, { outcome: ev.outcome, remarks: ev.remarks }, t.user.name); setAsk(null); setDone(true); }}>
            The application moves on to the evaluation summary for the deliberation. You can&apos;t change your findings after this.
          </Confirm>
        )}
      </>
    );
  }

  return (
    <>
      <BackLink to={`/evaluator/applicant/${t.id}`}>{a.name}</BackLink>
      <PageHeader title="Points and outcome" sub="Review the computed points, then record your evaluation outcome. Points are computed by the system and cannot be edited." />
      {!t.isMine && <Banner tone="warn" title="View only">Only the assigned evaluator can record the outcome.</Banner>}
      <Card title="Points">
        <KV items={[['Applicant', a.name], ['Computed points', fmt(total)], ['Computed rank', computedRank(total, t.state.setup)], ['Documents verified', `${sum.verified} of ${sum.total}`]]} />
        {live && (
          <div className="table-wrap soft"><table>
            <thead><tr><th>Criterion</th><th className="num">Raw</th><th className="num">Weight</th><th className="num">Points</th></tr></thead>
            <tbody>
              {pts.rows.map((r) => <tr key={r.key}><td>{r.label}</td><td className="num">{fmt(r.raw)}</td><td className="num">{r.weight}</td><td className="num">{fmt(r.weighted)}</td></tr>)}
              <tr><td colSpan="3">Base points ({a.appliedRank})</td><td className="num">{fmt(pts.base)}</td></tr>
              <tr className="total"><td colSpan="3">Total points</td><td className="num">{fmt(pts.total)}</td></tr>
            </tbody>
          </table></div>
        )}
      </Card>
      <Card title="Evaluation outcome">
        <fieldset style={{ border: 0, padding: 0, margin: 0 }} disabled={!t.isMine}>
          <legend className="small muted">Outcome</legend>
          <div className="choice-list">
            {[EVAL.PASS, EVAL.REV, EVAL.FAIL].map((v) => <label key={v} className={outcome === v ? 'on' : ''}><input type="radio" name="outcome" checked={outcome === v} onChange={() => { setOutcome(v); setErr(''); }} />{v}</label>)}
          </div>
          <Textarea label={outcome && outcome !== EVAL.PASS ? 'Remarks (required for For Revision or Not Passed)' : 'Remarks'} placeholder="Record your remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} hint={outcome && outcome !== EVAL.PASS ? 'State what the applicant must fix. This is sent to the applicant.' : undefined} />
        </fieldset>
        {err && <Banner tone="error">{err}</Banner>}
        <p className="small muted">After the evaluation is confirmed, only HRMD can change the outcome, with a logged reason.</p>
        {t.isMine && <Button onClick={record}>Record outcome</Button>}
      </Card>
      {ask === 'record' && (
        <Confirm title="Record this outcome?" confirmLabel="Record outcome" onCancel={() => setAsk(null)} onConfirm={() => { t.actions.saveEvaluation(t.id, { outcome, remarks: remarks.trim() }); setAsk(null); setDone('recorded'); }}>
          {a.name} · {outcome}. After the evaluation is confirmed, only HRMD can change the outcome.
        </Confirm>
      )}
      {done === 'recorded' && <Notice title="Outcome recorded" label="Done" onClose={() => { setDone(null); setStep('confirm'); }}>{a.name}&apos;s outcome was recorded as {outcome}. Next, confirm the evaluation.</Notice>}
    </>
  );
}