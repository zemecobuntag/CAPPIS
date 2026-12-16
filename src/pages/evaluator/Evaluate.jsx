import { useState } from 'react';
import { BackLink, Badge, Banner, Button, Card, Check, Confirm, Empty, KV, Modal, Notice, PageHeader, Textarea } from '../../components/ui.jsx';
import { cfpCleared, EVAL } from '../../data/mock.js';
import { fmt } from '../../lib/points.js';
import { fmtDate } from '../../lib/format.js';
import { useTarget, NotFoundApplicant } from './shared.jsx';

function ItemReview({ item, review, locked, onSave }) {
  const [status, setStatus] = useState(review?.status || '');
  const [note, setNote] = useState(review?.note || '');
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [matches, setMatches] = useState(review?.status === 'verified');
  const [ask, setAsk] = useState(false);
  function commit() {
    onSave({ status, note: note.trim() });
    setSaved(true);
  }
  function save() {
    if (!status) return setErr('Choose a finding first.');
    if (item.reused && status === 'verified') {
      if (!item.bor) return setErr('No BOR-approved form is attached. Request a revision instead.');
      if (!matches) return setErr('Confirm that the BOR form matches the reused credentials.');
    }
    if (status !== 'verified' && !note.trim()) return setErr('Add a note so the applicant knows what to fix.');
    setErr('');
    if (item.group === 'coa') return setAsk(true);
    commit();
  }
  return (
    <Card>
      <div className="row-between">
        <div><h3>{item.label}</h3><p className="small muted">{item.file}{item.points ? ` · ${fmt(item.points)} raw points` : ''}</p></div>
        <span className="row">
          {review && <Badge tone={review.status === 'verified' ? 'green' : 'red'}>{review.status === 'verified' ? 'Verified' : review.status === 'revision' ? 'Revision requested' : 'Not Verified'}</Badge>}
          <Button size="sm" variant="secondary" onClick={() => setViewing(true)}>View document</Button>
        </span>
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }} disabled={locked}>
        <legend className="small muted">Findings</legend>
        <div className="radio-row">
          {[['verified', item.reused ? 'Verify reused credential' : 'Verified'], ['invalid', 'Not Verified'], ['revision', 'Request revision']].map(([v, l]) => (
            <label key={v}><input type="radio" name={`s-${item.id}`} checked={status === v} onChange={() => { setStatus(v); setErr(''); setSaved(false); }} />{l}</label>
          ))}
        </div>
        {item.reused && (
          <div className="stack">
            {item.bor ? <KV items={[['BOR-approved form', item.bor.file], ['BOR resolution no.', item.bor.number], ['Date approved', fmtDate(item.bor.date)]]} /> : <Banner tone="error">No BOR-approved form is attached.</Banner>}
            <Check checked={matches} onChange={(e) => { setMatches(e.target.checked); setErr(''); setSaved(false); }}>The BOR form matches the reused credentials.</Check>
          </div>
        )}
        <Textarea label="Findings" value={note} error={err} onChange={(e) => { setNote(e.target.value); setSaved(false); }} />
      </fieldset>
      {!locked && <div className="row"><Button size="sm" onClick={save}>Record findings</Button>{saved && <span className="small muted">Saved.</span>}</div>}
      {ask && (
        <Confirm title="Record this COA result?" confirmLabel="Record COA result" onCancel={() => setAsk(false)} onConfirm={() => { setAsk(false); commit(); }}>
          {status === 'verified' ? 'The COA is marked Verified and the CFP check can go on.' : 'The applicant will be asked to upload a new copy of the COA.'}
        </Confirm>
      )}
      {viewing && (
        <Modal title="Document view" onClose={() => setViewing(false)} actions={<Button onClick={() => setViewing(false)}>Close</Button>}>
          <strong>{item.label}</strong>
          <p>File: {item.file}</p>
          <p className="small">Preview is not available in this demo. A real deployment would show the uploaded file here.</p>
        </Modal>
      )}
    </Card>
  );
}

// CFP outcome (Passed / For Revision / Not Passed), recorded inside Evaluate COA & CFP. Passed opens rank credentials.
function CfpOutcome({ t }) {
  const [decision, setDecision] = useState('');
  const [note, setNote] = useState('');
  const [updateCoa, setUpdateCoa] = useState(false);
  const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(null);
  const a = t.applicant;
  const cleared = cfpCleared(a);
  const waiting = (t.state.feedback[a.id] || []).some((f) => !f.resolved && f.itemId.startsWith('cfp'));
  const failed = t.state.cfpScreening?.[a.id]?.outcome === EVAL.FAIL;
  const canAct = t.isMine && a.progress === 2 && !cleared && !waiting && !failed;

  function ask() {
    if (!decision) return setErr('Choose Passed, For Revision or Not Passed.');
    if (decision !== EVAL.PASS && !note.trim()) return setErr('Add a note so the applicant knows what to fix.');
    setErr('');
    setConfirm(true);
  }
  return (
    <Card title="CFP outcome">
      {cleared ? <Banner tone="success" title={`CFP outcome: ${EVAL.PASS}`}>Rank credentials are open for this applicant.</Banner>
        : failed ? <Banner tone="error" title={`CFP outcome: ${EVAL.FAIL}`}>{t.state.cfpScreening[a.id].note}</Banner>
        : waiting ? <Banner tone="warn" title="Waiting for the applicant">A revision was requested. The CFP outcome reopens after the applicant resubmits.</Banner>
        : !canAct ? <p className="muted">Only the assigned evaluator records the CFP outcome.</p> : (
          <>
            <p className="small muted">Review the documents above first. A Passed outcome lets the applicant submit rank credentials.</p>
            <div className="radio-row">
              {[EVAL.PASS, EVAL.REV, EVAL.FAIL].map((v) => <label key={v}><input type="radio" name="cfp-decision" checked={decision === v} onChange={() => { setDecision(v); setErr(''); }} />{v}</label>)}
            </div>
            {decision !== EVAL.PASS && decision && (
              <>
                <Textarea label="Remarks" value={note} onChange={(e) => setNote(e.target.value)} />
                {decision === EVAL.REV && <Check checked={updateCoa} onChange={(e) => setUpdateCoa(e.target.checked)}>Flag the COA for update</Check>}
              </>
            )}
            {err && <Banner tone="error">{err}</Banner>}
            <Button onClick={ask}>Send CFP outcome</Button>
          </>
        )}
      {confirm && (
        <Confirm title={`Send CFP outcome: ${decision}?`} confirmLabel="Send" onCancel={() => setConfirm(false)} onConfirm={() => {
          t.actions.screenCfp(a.id, { outcome: decision, note: note.trim(), updateCoa: decision === EVAL.REV && updateCoa }, t.user.name);
          setConfirm(false);
          setDone(decision);
        }}>
          {decision === EVAL.PASS ? 'Rank credentials open for the applicant and they are notified.' : decision === EVAL.REV ? 'The applicant is notified and can resubmit the CFP requirements.' : 'The applicant is notified. Rank credentials stay closed.'}
        </Confirm>
      )}
      {done && <Notice title={`CFP outcome sent: ${done}`} onClose={() => setDone(null)}>{done === EVAL.PASS ? 'The applicant can now submit rank credentials.' : done === EVAL.FAIL ? 'The applicant was notified of the result.' : 'The applicant was asked to resubmit.'}</Notice>}
    </Card>
  );
}

export function EvalDocs({ mode }) {
  const t = useTarget();
  const [coaDone, setCoaDone] = useState(false);
  if (!t.applicant || t.applicant.progress < 2) return <NotFoundApplicant />;
  const groups = mode === 'credentials' ? ['cred'] : ['coa', 'cfp'];
  const items = t.items.filter((i) => groups.includes(i.group));
  const raw = items.reduce((s, i) => s + (i.points || 0), 0);
  return (
    <>
      <BackLink to={`/evaluator/applicant/${t.id}`}>{t.applicant.name}</BackLink>
      <PageHeader title={mode === 'credentials' ? 'Evaluate credentials' : 'Evaluate COA & CFP'} sub={t.applicant.name} />
      {!t.isMine && <Banner tone="warn" title="View only">Only the assigned evaluator can record findings.</Banner>}
      {t.isMine && t.evaluation?.confirmed && <Banner tone="success" title="Evaluation confirmed">Findings are locked.</Banner>}
      {items.length === 0 ? <Empty title="Nothing to evaluate">This applicant has no documents in this group.</Empty> : items.map((i) => (
        <ItemReview key={`${i.id}-${t.reviews[i.id]?.status || 'none'}`} item={i} review={t.reviews[i.id]} locked={t.locked} onSave={(r) => { t.actions.setReview(t.id, i.id, r, t.user.name, i.label); if (i.group === 'coa') setCoaDone(true); }} />
      ))}
      {coaDone && <Notice title="COA result recorded" label="Done" onClose={() => setCoaDone(false)}>{t.applicant.name} can see the COA result.</Notice>}
      {mode === 'coa-cfp' && items.length > 0 && <CfpOutcome t={t} />}
      {mode === 'credentials' && items.length > 0 && <p className="muted">Raw points of the credentials listed: <strong>{fmt(raw)}</strong></p>}
      <div className="row">
        {mode === 'coa-cfp' && <Button variant="secondary" to={`/evaluator/credentials/${t.id}`}>Next: credentials</Button>}
        <Button variant="secondary" to={`/evaluator/outcome/${t.id}`}>Points & outcome</Button>
      </div>
    </>
  );
}