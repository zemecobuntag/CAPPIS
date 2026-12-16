import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Banner, Button, Check, Empty, Modal, Notice, Textarea } from '../../components/ui.jsx';
import { cfpCleared, EVAL } from '../../data/mock.js';
import { CRITERIA, fmt } from '../../lib/points.js';
import { fmtDate } from '../../lib/format.js';
import { useTarget, NotFoundApplicant } from './shared.jsx';

// Figma "Evaluate COA & CFP" / "Evaluate Credentials": item list, document viewer, applicant's entry and your result.
const RESULT = { verified: 'Satisfied', revision: 'Needs correction', invalid: 'Not met' };
const COA_RESULT = { verified: 'Verified', invalid: 'Not Verified' };
const CFP_LABEL = { [EVAL.PASS]: 'Eligible', [EVAL.REV]: 'For Revision', [EVAL.FAIL]: 'Not Eligible' };
const short = (item) => item.label.replace(/^CFP · /, '').replace(/^Rank requirement · /, '');

function itemState(item, review, feedback) {
  if (!review) return [item.group === 'cred' ? 'Not checked' : 'Not yet reviewed', 'gray'];
  const open = feedback.some((f) => f.itemId === item.id && !f.resolved);
  if (review.status !== 'verified' && review.sent && !open) return ['Resubmitted', 'blue'];
  if (item.group === 'coa') return [COA_RESULT[review.status] || 'Not Verified', review.status === 'verified' ? 'green' : 'red'];
  return [RESULT[review.status], review.status === 'verified' ? 'green' : review.status === 'revision' ? 'yellow' : 'red'];
}

function Viewer({ item, name, tab, setTab }) {
  const files = String(item.file || '').split(', ').filter(Boolean);
  const [page, setPage] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [full, setFull] = useState(false);
  const shown = tab === 'bor' ? item.bor?.file || 'BOR-approved form missing' : files[page] || item.file || 'No file';
  const paper = (
    <div className="ev-paper" style={{ transform: `scale(${zoom / 100})` }}>
      <h3>{tab === 'bor' ? 'BOR-approved form' : short(item)}</h3>
      <p className="small muted">Sample preview: {name}</p>
      <table><tbody>
        <tr><td>Name</td><td>{name}</td></tr>
        <tr><td>File</td><td>{shown}</td></tr>
        {tab === 'bor' && item.bor && <tr><td>BOR resolution</td><td>{item.bor.number}, {fmtDate(item.bor.date)}</td></tr>}
      </tbody></table>
    </div>
  );
  return (
    <section className="card ev-view">
      <div className="row-between">
        <span className="row">
          {files.length > 1 && tab !== 'bor' && <Button size="sm" variant="secondary" aria-label="Previous file" disabled={page === 0} onClick={() => setPage(page - 1)}>‹</Button>}
          <strong className="small">{tab === 'bor' ? 'BOR-approved form' : files.length > 1 ? `File ${page + 1} of ${files.length}` : short(item)}</strong>
          {files.length > 1 && tab !== 'bor' && <Button size="sm" variant="secondary" aria-label="Next file" disabled={page === files.length - 1} onClick={() => setPage(page + 1)}>›</Button>}
        </span>
        <span className="row">
          <Button size="sm" variant="secondary" aria-label="Zoom out" disabled={zoom <= 50} onClick={() => setZoom(zoom - 25)}>−</Button>
          <span className="small">{zoom}%</span>
          <Button size="sm" variant="secondary" aria-label="Zoom in" disabled={zoom >= 200} onClick={() => setZoom(zoom + 25)}>+</Button>
          <Button size="sm" variant="secondary" onClick={() => setFull(true)}>Full screen</Button>
        </span>
      </div>
      {item.reused && (
        <div className="seg" role="group" aria-label="Document">
          <button type="button" className={tab !== 'bor' ? 'on' : ''} onClick={() => setTab('doc')}>Original document</button>
          <button type="button" className={tab === 'bor' ? 'on' : ''} onClick={() => setTab('bor')}>BOR-approved form</button>
        </div>
      )}
      <div className="ev-canvas">{paper}</div>
      {full && <Modal title={short(item)} onClose={() => setFull(false)} actions={<Button onClick={() => setFull(false)}>Close</Button>}><div className="ev-canvas">{paper}</div></Modal>}
    </section>
  );
}

function ResultPanel({ item, review, locked, coaFlag, setCoaFlag, onSave }) {
  const isCoa = item.group === 'coa';
  const [status, setStatus] = useState(review?.status || '');
  const [note, setNote] = useState(review?.note || '');
  const [err, setErr] = useState('');
  const options = isCoa ? [['verified', 'Verified'], ['invalid', 'Not Verified']] : [['verified', 'Satisfied'], ['revision', 'Needs correction'], ['invalid', 'Not met']];
  function save(s = status) {
    if (!s) return setErr('Choose a result first.');
    if (s === 'verified' && item.reused && !item.bor) return setErr('No BOR-approved form is attached. Choose Needs correction instead.');
    if (s !== 'verified' && !note.trim()) return setErr(`Remarks are required for ${isCoa ? 'Not Verified' : 'Needs correction or Not met'}.`);
    setErr('');
    onSave({ status: s, note: s === 'verified' ? '' : note.trim() });
  }
  const pick = (s) => { setStatus(s); setErr(''); if (s === 'verified' && !isCoa) save(s); };
  return (
    <div className="stack">
      <strong className="small">Your result</strong>
      <div className="ev-results">
        {options.map(([v, l]) => <button key={v} type="button" disabled={locked} className={`ev-res ev-${v}${status === v ? ' on' : ''}`} aria-pressed={status === v} onClick={() => pick(v)}>{l}</button>)}
      </div>
      {(status && status !== 'verified') || isCoa ? (
        <>
          <Textarea label={`Remarks (required for ${isCoa ? 'Not Verified' : 'Needs correction or Not met'})`} value={note} disabled={locked} onChange={(e) => { setNote(e.target.value); setErr(''); }} />
          {!isCoa && <Check checked={!!coaFlag} onChange={(e) => setCoaFlag(e.target.checked)}>COA also needs updating</Check>}
          {isCoa && status && <div className="cfp-detail small">The applicant will see:<br /><strong>{status === 'verified' ? 'Verified' : 'Not Verified: please upload a new copy'}</strong></div>}
          {!locked && <Button size="sm" onClick={() => save()}>{isCoa ? 'Record COA result' : 'Save result'}</Button>}
        </>
      ) : null}
      {err && <p className="small error-text">{err}</p>}
    </div>
  );
}

export function EvalDocs({ mode }) {
  const t = useTarget();
  const [sel, setSel] = useState(null);
  const [tab, setTab] = useState('doc');
  const [coaFlags, setCoaFlags] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [outcome, setOutcome] = useState('');
  const [sent, setSent] = useState(null);
  const [coaAsk, setCoaAsk] = useState(null);
  const [coaDone, setCoaDone] = useState(false);
  const [reqCoa, setReqCoa] = useState(false);
  const [coaNote, setCoaNote] = useState('');
  if (!t.applicant || t.applicant.progress < 2) return <NotFoundApplicant />;
  const a = t.applicant;
  const isCred = mode === 'credentials';
  const feedback = t.state.feedback[a.id] || [];
  const items = t.items.filter((i) => (isCred ? i.group === 'cred' : i.group === 'cfp'));
  const coa = t.items.find((i) => i.group === 'coa');
  const all = isCred ? items : [coa, ...items].filter(Boolean);
  const current = all.find((i) => i.id === sel) || all.find((i) => i.group !== 'coa') || all[0];
  const reviewed = (i) => t.reviews[i.id] && !(t.reviews[i.id].status !== 'verified' && t.reviews[i.id].sent && !feedback.some((f) => f.itemId === i.id && !f.resolved));
  const left = items.filter((i) => !reviewed(i)).length;
  const recheck = items.filter((i) => t.reviews[i.id] && !reviewed(i)).length;
  const flagged = items.filter((i) => reviewed(i) && t.reviews[i.id].status !== 'verified');
  const flags = Object.entries(coaFlags).filter(([, v]) => v).map(([k]) => all.find((i) => i.id === k)).filter(Boolean);
  const cleared = cfpCleared(a);
  const failed = t.state.cfpScreening?.[a.id]?.outcome === EVAL.FAIL;
  const waiting = feedback.some((f) => !f.resolved && f.itemId.startsWith(isCred ? 'cred' : 'cfp'));
  const canSubmit = t.isMine && !t.locked && items.length > 0 && left === 0 && (isCred ? a.progress >= 3 && !waiting : a.progress === 2 && !cleared && !failed && !waiting);
  const suggested = flagged.some((i) => t.reviews[i.id].status === 'revision') ? EVAL.REV : flagged.length ? EVAL.FAIL : EVAL.PASS;
  const claimed = items.reduce((s, i) => s + Number(i.points || 0), 0);
  const need = t.state.setup.levels?.[a.appliedRank]?.[0];
  const pick = (i) => { setSel(i.id); setTab('doc'); };
  const groups = isCred ? CRITERIA.map((k) => ({ k, list: items.filter((i) => i.label.startsWith(`${k.label} ·`)) })).filter((g) => g.list.length) : null;
  const other = isCred ? items.filter((i) => !CRITERIA.some((k) => i.label.startsWith(`${k.label} ·`))) : [];

  function saveResult(item, r) {
    if (item.group === 'coa') return setCoaAsk(r);
    t.actions.setReview(a.id, item.id, r, t.user.name, item.label);
  }
  function send() {
    const updateCoa = flags.length > 0;
    const sendList = flagged.map((i) => ({ id: i.id, label: i.label, note: t.reviews[i.id].note, status: t.reviews[i.id].status }));
    if (isCred) t.actions.sendCredentialEvaluation(a.id, t.user.name, sendList, updateCoa ? coaNote || flags.map((i) => `${short(i)}: ${t.reviews[i.id]?.note || ''}`).join('; ') : '');
    else t.actions.screenCfp(a.id, { outcome: outcome || suggested, note: flagged.map((i) => `${short(i)}: ${t.reviews[i.id].note}`).join(' ') || 'All CFP requirements are satisfied.', updateCoa }, t.user.name, (outcome || suggested) === EVAL.REV ? sendList : []);
    setSubmitting(false);
    setSent(isCred ? 'creds' : outcome || suggested);
  }
  const listButton = (i) => {
    const [l, tone] = itemState(i, t.reviews[i.id], feedback);
    return (
      <button key={i.id} type="button" className={`ev-item${current?.id === i.id ? ' on' : ''}`} onClick={() => pick(i)}>
        <strong>{i.group === 'coa' ? 'COA' : isCred && CRITERIA.some((k) => i.label.startsWith(`${k.label} ·`)) ? i.label.split(' · ').slice(1).join(' · ') : short(i)}</strong>
        <span className={`small ev-${tone}`}>{isCred ? `${fmt(i.points)} · ` : ''}{l}</span>
      </button>
    );
  };

  return (
    <>
      <div className="row-between">
        <p className="crumbs small"><Link to={`/evaluator/${isCred ? 'credentials' : 'coa-cfp'}`}>‹ {isCred ? 'Evaluate Credentials' : 'Evaluate COA & CFP'}</Link> <strong>{a.name}</strong>{recheck > 0 && <> · Resubmitted · {recheck} item{recheck > 1 ? 's' : ''} to re-check</>}</p>
        <span className="row">
          {coa && <Button size="sm" variant="secondary" onClick={() => (isCred ? setReqCoa('view') : pick(coa))}>View COA</Button>}
          <Button size="sm" variant="secondary" disabled={t.locked} onClick={() => setReqCoa(true)}>Request updated COA{flags.length ? ` (${flags.length})` : ''}</Button>
        </span>
      </div>
      <h1 className="ev-title">{isCred ? 'Evaluate Credentials' : current?.group === 'coa' ? 'Evaluate COA' : 'Evaluate CFP'}</h1>
      {!t.isMine && <Banner tone="warn" title="View only">Only the assigned evaluator can record results.</Banner>}
      {t.isMine && t.evaluation?.confirmed && <Banner tone="success" title="Evaluation confirmed">Results are locked.</Banner>}
      {!isCred && cleared && <Banner tone="success" title={`CFP outcome: ${CFP_LABEL[EVAL.PASS]}`}>Rank credentials are open for this applicant.</Banner>}
      {!isCred && failed && <Banner tone="error" title={`CFP outcome: ${CFP_LABEL[EVAL.FAIL]}`}>{t.state.cfpScreening[a.id].note}</Banner>}
      {waiting && <Banner tone="warn" title="Waiting for the applicant">Corrections were sent. The items reopen for re-checking after the applicant resubmits.</Banner>}
      {all.length === 0 || !current ? <Empty title="Nothing to evaluate">This applicant has no documents in this group yet.</Empty> : (
        <div className="ev-grid">
          <nav className="ev-list" aria-label="Items">
            {isCred ? (
              <>
                {groups.map(({ k, list }) => (
                  <div key={k.key} className="stack-sm" style={{ display: 'grid' }}>
                    <div className="row-between small"><strong>{k.label}</strong><strong>{fmt(list.reduce((s, i) => s + Number(i.points || 0), 0))}</strong></div>
                    {list.map(listButton)}
                  </div>
                ))}
                {other.map(listButton)}
              </>
            ) : all.map(listButton)}
          </nav>
          <Viewer key={current.id} item={current} name={a.name} tab={tab} setTab={setTab} />
          <section className="card ev-side">
            <strong className="small">Applicant&apos;s entry</strong>
            <dl className="kv">
              <div><dt>{current.group === 'coa' ? 'Document' : 'Entry'}</dt><dd>{short(current)}</dd></div>
              <div><dt>File</dt><dd>{current.file || '—'}</dd></div>
              {current.reused && <div><dt>Record</dt><dd>Confirmed (Reused)</dd></div>}
              {current.bor && <div><dt>BOR resolution</dt><dd>{current.bor.number}, {fmtDate(current.bor.date)}</dd></div>}
              {current.points !== undefined && <div><dt>Points (system)</dt><dd>{fmt(current.points)}</dd></div>}
            </dl>
            {t.reviews[current.id] && itemState(current, t.reviews[current.id], feedback)[0] === 'Resubmitted' && <div className="cfp-note"><strong className="small">Your earlier remarks</strong><p className="small">{t.reviews[current.id].note}</p></div>}
            <ResultPanel key={`${current.id}-${t.reviews[current.id]?.status || ''}`} item={current} review={reviewed(current) ? t.reviews[current.id] : null} locked={t.locked} coaFlag={coaFlags[current.id]} setCoaFlag={(v) => setCoaFlags({ ...coaFlags, [current.id]: v })} onSave={(r) => saveResult(current, r)} />
            <div className="stack">
              <Button disabled={!canSubmit} onClick={() => { setOutcome(suggested); setSubmitting(true); }}>{recheck > 0 || items.some((i) => itemState(i, t.reviews[i.id], feedback)[0] === 'Resubmitted') ? 'Submit re-evaluation' : isCred ? 'Submit credentials evaluation' : 'Submit CFP evaluation'}</Button>
              <p className="small muted">{left ? `${left} item${left > 1 ? 's' : ''} left to review` : 'All items reviewed'}</p>
            </div>
            {isCred && (
              <dl className="kv ev-total">
                <div><dt>Claimed total</dt><dd>{fmt(claimed)}</dd></div>
                {need !== undefined && need !== null && <div><dt>Required ({a.appliedRank} I)</dt><dd>{fmt(need)}</dd></div>}
              </dl>
            )}
          </section>
        </div>
      )}
      <div className="row">
        {!isCred && <Button variant="secondary" to={`/evaluator/credentials/${t.id}`}>Next: credentials</Button>}
        <Button variant="secondary" to={`/evaluator/outcome/${t.id}`}>Points & outcome</Button>
      </div>

      {submitting && (
        <Modal title={isCred ? 'Submit credentials evaluation' : 'Submit CFP evaluation'} onClose={() => setSubmitting(false)} actions={<><Button variant="secondary" onClick={() => setSubmitting(false)}>Go back</Button><Button onClick={send}>Submit and send email</Button></>}>
          {!isCred && (
            <>
              <p className="small muted">Suggested outcome, based on your results</p>
              <div className="ev-results">
                {[EVAL.PASS, EVAL.REV, EVAL.FAIL].map((v) => <button key={v} type="button" className={`ev-res${outcome === v ? ' on' : ''}`} aria-pressed={outcome === v} onClick={() => setOutcome(v)}>{CFP_LABEL[v]}</button>)}
              </div>
            </>
          )}
          {flagged.map((i) => <div key={i.id} className="cfp-note"><strong className="small">{short(i)}: {RESULT[t.reviews[i.id].status]}</strong><p className="small">{t.reviews[i.id].note}</p></div>)}
          <p className="small muted">{flagged.length ? `The applicant will be emailed.${flags.length ? ' The COA update is included.' : ''} Only ${flags.length ? 'the COA and ' : ''}${flagged.map(short).join(', ')} reopen; all other items stay locked.` : 'The applicant will be emailed. Every item is satisfied.'}</p>
        </Modal>
      )}
      {sent && <Notice title={isCred ? 'Credentials evaluation sent' : 'CFP evaluation sent'} label="Done" onClose={() => setSent(null)}>{a.name} was emailed the result{isCred ? '' : `: ${CFP_LABEL[sent]}`}.{flagged.length ? ` Only ${flags.length ? 'the COA and ' : ''}${flagged.map(short).join(', ')} reopen; all other items stay locked.` : ''}</Notice>}
      {coaAsk && (
        <Modal title="Record this COA result?" onClose={() => setCoaAsk(null)} actions={<><Button variant="secondary" onClick={() => setCoaAsk(null)}>Cancel</Button><Button onClick={() => { t.actions.setReview(a.id, coa.id, coaAsk, t.user.name, coa.label); setCoaAsk(null); setCoaDone(true); }}>Record COA result</Button></>}>
          {coaAsk.status === 'verified' ? 'The COA is marked Verified and the CFP check can go on.' : 'The applicant will be asked to upload a new copy of the COA.'}
        </Modal>
      )}
      {coaDone && <Notice title="COA result recorded" label="Done" onClose={() => setCoaDone(false)}>{a.name} can see the COA result.</Notice>}
      {reqCoa === 'view' && coa && <Modal title="Certificate of Authenticity" onClose={() => setReqCoa(false)} actions={<Button onClick={() => setReqCoa(false)}>Close</Button>}><p>File: {coa.file}</p><p className="small muted">Result: {itemState(coa, t.reviews[coa.id], feedback)[0]}</p></Modal>}
      {reqCoa === true && (
        <Modal title="Request updated COA" onClose={() => setReqCoa(false)} actions={<><Button variant="secondary" onClick={() => setReqCoa(false)}>Cancel</Button><Button disabled={!flags.length} onClick={() => setReqCoa(false)}>Add to corrections</Button></>}>
          {coa && <p className="small muted">Current COA · {t.reviews[coa.id]?.status === 'verified' ? 'Verified' : 'Not yet verified'}</p>}
          {flags.length ? <div className="cfp-detail small">Please update your COA because of:<br />{flags.map((i) => <span key={i.id} className="block">{short(i)}{t.reviews[i.id]?.note ? `: ${t.reviews[i.id].note}` : ''}</span>)}</div> : <p className="small">Tick &quot;COA also needs updating&quot; on an item first.</p>}
          <Textarea label="Extra note (optional)" value={coaNote} onChange={(e) => setCoaNote(e.target.value)} />
          <p className="small muted">The request is sent with the evaluation when you submit it.</p>
        </Modal>
      )}
    </>
  );
}