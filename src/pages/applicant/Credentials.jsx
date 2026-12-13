import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BackLink, Badge, Banner, Button, Card, Confirm, Empty, FilePicker, KV, Modal, Notice, PageHeader, Select, Input, validateFile } from '../../components/ui.jsx';
import { fmtDate, stamp } from '../../lib/format.js';
import { CREDENTIAL_TYPES, CRITERIA, computePoints, fmt, sumRaw } from '../../lib/points.js';
import { useMine, LockedNotice, PAST_EVALUATION, StageBar, STATUS_TONE } from './shared.jsx';

// A13 · Credentials overview: CAPP Form 2 summary and Form 3 evaluation details
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

export function Credentials() {
  const { state, actions, applicant, journey, feedback, p, credsOpen, closed, revClosed } = useMine();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const [draftMsg, setDraftMsg] = useState('');
  if (!credsOpen) return <><BackLink to="/applicant/journey">My Promotion Journey</BackLink><PageHeader title="Credentials" /><LockedNotice text={p < 2 ? 'Submit your CFP requirements first.' : 'Your evaluator must record a Passed CFP outcome first. This stage opens after that.'} /></>;
  const c = state.cycle;
  const fbs = feedback.filter((x) => !x.resolved && x.itemId.startsWith('cred'));
  const isOpen = fbs.length > 0;
  const noteOf = (id) => fbs.find((x) => x.itemId === `cred-${id}`);
  const lockedOut = isOpen ? revClosed : !journey.credsSubmitted && closed;
  const canEdit = isOpen ? !revClosed : !journey.credsSubmitted && !closed;
  const status = lockedOut ? 'Not submitted' : isOpen ? 'For Revision' : journey.credsSubmitted ? 'Submitted' : 'Draft';
  const deadline = `${fmtDate(isOpen ? c.revisionDeadline : c.deadline)}, 5:00 PM`;
  const hasReused = journey.credentials.some((x) => x.reused);
  const missingBor = hasReused && !journey.borForm;
  const pts = computePoints(sumRaw(journey.credentials), applicant.appliedRank, state.setup);
  const filled = CRITERIA.filter((k) => journey.credentials.some((x) => x.criterion === k.key)).length;

  return (
    <>
      <BackLink to="/applicant/journey">My Promotion Journey</BackLink>
      <PageHeader title="Credentials" sub={`Stage 3 of 3 · Seven ISRP criteria for ${applicant.appliedRank}`} actions={<Badge tone={STATUS_TONE[status]}>{status}</Badge>} />
      <StageBar items={[['COA', 'Accepted'], ['CFP requirements', 'Accepted'], ['Credentials', lockedOut ? 'Closed' : isOpen ? 'For revision' : journey.credsSubmitted ? 'Submitted' : 'In progress']]} current={2} />
      {lockedOut ? (
        <Banner tone="error" title={isOpen ? 'Revision closed' : 'Submission closed'}>The deadline was {deadline}. Late submissions are not accepted. Contact HRMD if you believe this is an error.</Banner>
      ) : draftMsg ? (
        <Banner tone="success" title={`Draft saved at ${draftMsg}`}>Your draft is not submitted yet. Submit your credentials before {deadline}.</Banner>
      ) : isOpen ? (
        <Banner tone="warn" title={`Revision requested by ${fbs[0].from} on ${fbs[0].at}`}>Fix the credential{fbs.length > 1 ? 's' : ''} marked below and resubmit by {deadline}.</Banner>
      ) : journey.credsSubmitted ? (
        <Banner tone="success" title="Credentials submitted">Your evaluator is reviewing them. You cannot add or remove credentials now.</Banner>
      ) : (
        <Banner title={`CFP requirements accepted. Credentials are open until ${deadline}.`}>Points are computed by the system each time you save or submit, using HRMD&apos;s Rank/Credential Setup. The layout follows CAPP Form 2 (summary) and Form 3 (evaluation details).</Banner>
      )}
      <div className="journey">
        <Card title="Summary of points earned">
          <p className="small muted">CAPP Form 2 · read-only</p>
          <div className="table-wrap"><table>
            <thead><tr><th></th><th>Evaluation criteria</th><th className="num">Total raw points</th><th className="num">Weight</th><th className="num">Weighted points</th></tr></thead>
            <tbody>
              {pts.rows.map((r, i) => <tr key={r.key}><td>{ROMAN[i]}.</td><td>{r.label}</td><td className="num">{fmt(r.raw)}</td><td className="num">{r.weight}</td><td className="num">{fmt(r.weighted)}</td></tr>)}
              <tr><td></td><td colSpan="3">Sub-total</td><td className="num">{fmt(pts.subtotal)}</td></tr>
              <tr><td></td><td colSpan="3">Add (base points)</td><td className="num">{fmt(pts.base)}</td></tr>
              <tr className="total"><td></td><td colSpan="3">TOTAL</td><td className="num">{fmt(pts.total)}</td></tr>
            </tbody>
          </table></div>
        </Card>
        <aside className="stack">
          <Card title="Your projected points">
            <p className="rank-big">{Math.round(pts.total)}</p>
            <p className="small muted">points ({fmt(pts.total)}, rounded) · applying for {applicant.appliedRank}</p>
            <p className="small muted">A projection only. The CAPP recommends the rank, and it is final after the BOR decision.</p>
          </Card>
          <Card title={isOpen ? 'Resubmission' : 'Submission'}>
            <KV items={[
              [isOpen ? 'Revision deadline' : 'Deadline', deadline],
              isOpen ? ['To fix', `${fbs.length} credential${fbs.length > 1 ? 's' : ''}`] : ['Sections complete', `${filled} of ${CRITERIA.length}`],
              ['Status', <Badge key="s" tone={STATUS_TONE[status]}>{status}</Badge>],
            ]} />
            <div className="stack">
              <Button disabled={!canEdit || journey.credentials.length === 0 || missingBor} onClick={() => setConfirm(true)}>{isOpen ? 'Resubmit credentials' : 'Submit credentials'}</Button>
              {!journey.credsSubmitted && <Button variant="secondary" disabled={!canEdit} onClick={() => { actions.saveDraft(applicant.id); setDraftMsg(stamp()); }}>Save draft</Button>}
            </div>
            <p className="small muted">{!canEdit ? 'Submitting is turned off.' : journey.credentials.length === 0 ? 'Add at least one credential to submit.' : missingBor ? 'Attach the BOR-approved form to submit reused credentials.' : 'A saved draft is not a submission.'}</p>
          </Card>
        </aside>
      </div>
      <Card title="Evaluation details" action={canEdit && <Button size="sm" variant="secondary" to="/applicant/credentials/reuse">Reuse previous credentials</Button>}>
        <p className="small muted">CAPP Form 3 · one group per ISRP criterion{canEdit ? ' · add or remove credentials in each group' : ''}</p>
        <div className="table-wrap wrap"><table className="form3">
          <thead><tr><th>Section</th><th>Credential</th><th>Details</th><th className="num">Raw points</th><th className="num">Weight</th><th className="num">Weighted</th>{canEdit && <th></th>}</tr></thead>
          <tbody>
            {CRITERIA.map((k, i) => {
              const r = pts.rows[i];
              const items = journey.credentials.filter((x) => x.criterion === k.key);
              return [
                <tr key={k.key} className="group-row"><td>{ROMAN[i]}</td><td colSpan="2">{k.label.toUpperCase()}</td><td className="num">{fmt(r.raw)}</td><td className="num">{r.weight}</td><td className="num">{fmt(r.weighted)}</td>{canEdit && <td></td>}</tr>,
                ...items.map((it) => {
                  const fb = noteOf(it.id);
                  return (
                    <tr key={it.id} className={fb ? 'row-current' : ''}>
                      <td></td>
                      <td><strong>{it.title}</strong>{fb && <><br /><span className="small">Evaluator: &quot;{fb.note}&quot;</span></>}</td>
                      <td className="small">{it.reused ? 'Reused from a BOR-approved evaluation' : [it.type, fmtDate(it.date)].filter(Boolean).join(' · ')}{it.file && <><br /><span className="muted">{it.file.name}</span></>}</td>
                      <td className="num">{fmt(it.points)}</td><td></td><td></td>
                      {canEdit && <td>{!isOpen && <Button size="sm" variant="ghost" aria-label={`Remove ${it.title}`} onClick={() => actions.removeCredential(applicant.id, it.id)}>Remove</Button>}</td>}
                    </tr>
                  );
                }),
                canEdit && !isOpen && <tr key={`${k.key}-add`}><td></td><td colSpan="6"><div className="row"><Button size="sm" variant="secondary" to={`/applicant/credentials/add/${k.key}`}>Add credential</Button>{items.length === 0 && <span className="small muted">No credentials added.</span>}</div></td></tr>,
                !canEdit && items.length === 0 && <tr key={`${k.key}-none`}><td></td><td colSpan="5" className="small muted">No credentials added.</td></tr>,
              ];
            })}
            <tr className="total"><td></td><td colSpan="4">TOTAL WEIGHTED POINTS + BASE POINTS ({fmt(pts.base)})</td><td className="num">{fmt(pts.total)}</td>{canEdit && <td></td>}</tr>
          </tbody>
        </table></div>
        <p className="small muted">Computed to 3 decimal places; only the grand total is rounded.</p>
      </Card>
      {hasReused && (
        <Card title="BOR-approved form">
          {journey.borForm ? (
            <KV items={[['File', journey.borForm.file?.name], ['BOR resolution no.', journey.borForm.number], ['Date approved', fmtDate(journey.borForm.date)]]} />
          ) : <Banner tone="error">Attach the BOR-approved form to submit reused credentials.</Banner>}
          {canEdit && <Button variant="secondary" to="/applicant/credentials/reuse">{journey.borForm ? 'Replace BOR form' : 'Attach BOR form'}</Button>}
        </Card>
      )}
      {confirm && (
        <Confirm title={isOpen ? 'Resubmit your credentials?' : 'Submit your credentials?'} confirmLabel="Submit" onCancel={() => setConfirm(false)} onConfirm={() => { actions.submitCredentials(applicant.id); setConfirm(false); setDone(isOpen ? 'resubmitted' : 'submitted'); }}>
          Your points are computed automatically after you submit.
        </Confirm>
      )}
      {done && <Notice title={`Credentials ${done}`} onClose={() => setDone(false)}>{done === 'resubmitted' ? 'Your evaluator will review the updated credentials.' : 'Your points are computed automatically. Your evaluator will review the credentials.'}</Notice>}
    </>
  );
}

// A14 · One criterion: its credentials, its points, and the Add credential popup (A14c/A14d)
export function AddCredential() {
  const { criterion } = useParams();
  const { state, actions, applicant, journey, feedback, credsOpen, closed, revClosed } = useMine();
  const [adding, setAdding] = useState(false);
  const [reusing, setReusing] = useState(false);
  const [fileErr, setFileErr] = useState('');
  const [f, setF] = useState({ type: '0', title: '', date: '', file: null });
  const [errs, setErrs] = useState({});
  const [draftMsg, setDraftMsg] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const [added, setAdded] = useState(false);
  const i = CRITERIA.findIndex((k) => k.key === criterion);
  const meta = CRITERIA[i];
  if (!meta) return <Empty title="Criterion not found" action={<Button to="/applicant/credentials">Back to Credentials</Button>} />;
  if (!credsOpen) return <LockedNotice text="Your evaluator must record a Passed CFP outcome first." />;
  const types = (state.setup.types?.[criterion] ?? CREDENTIAL_TYPES[criterion] ?? []).filter((t) => !t.retired);
  const fbs = feedback.filter((x) => !x.resolved && x.itemId.startsWith('cred'));
  const isOpen = fbs.length > 0;
  const canEdit = isOpen ? !revClosed : !journey.credsSubmitted && !closed;
  const status = isOpen ? 'For Revision' : journey.credsSubmitted ? 'Submitted' : 'Draft';
  const deadline = `${fmtDate(isOpen ? state.cycle.revisionDeadline : state.cycle.deadline)}, 5:00 PM`;
  const pts = computePoints(sumRaw(journey.credentials), applicant.appliedRank, state.setup);
  const row = pts.rows[i];
  const items = journey.credentials.filter((x) => x.criterion === criterion);
  const missingBor = journey.credentials.some((x) => x.reused) && !journey.borForm;

  function add() {
    const er = {};
    if (!f.title.trim()) er.title = 'Enter a title for this credential.';
    if (!f.date) er.date = 'Choose the date on the document.';
    else if (new Date(f.date) > new Date()) er.date = 'The date cannot be in the future.';
    const fe = validateFile(f.file);
    if (fe) er.file = fe;
    setErrs(er);
    if (Object.keys(er).length) return;
    const t = types[Number(f.type)];
    actions.addCredential(applicant.id, { criterion, title: f.title.trim(), type: t.label, points: t.points, date: f.date, file: f.file });
    setAdding(false);
    setF({ type: '0', title: '', date: '', file: null });
    setAdded(true);
  }

  return (
    <>
      <BackLink to="/applicant/credentials">Credentials</BackLink>
      <PageHeader title={`${ROMAN[i]}. ${meta.label}`} sub={`Criterion ${i + 1} of ${CRITERIA.length} · CAPP Form 3, section ${ROMAN[i]} · Points computed from the Rank/Credential Setup`} actions={<Badge tone={STATUS_TONE[status]}>{status}</Badge>} />
      <StageBar items={[['COA', 'Accepted'], ['CFP requirements', 'Accepted'], ['Credentials', isOpen ? 'For revision' : journey.credsSubmitted ? 'Submitted' : 'In progress']]} current={2} />
      {draftMsg ? (
        <Banner tone="success" title={`Draft saved at ${draftMsg}`}>Your credentials are not submitted yet. Points were recomputed for the draft. Submit before {deadline}.</Banner>
      ) : isOpen && canEdit && (
        <Banner tone="warn" title={`Revision requested by ${fbs[0].from} on ${fbs[0].at}`}>Fix the credential{fbs.length > 1 ? 's' : ''} marked Needs correction and resubmit by {deadline}. Points are recomputed when you resubmit.</Banner>
      )}
      {fileErr && <Banner tone="error">{fileErr}</Banner>}
      <div className="crit-layout">
        <nav className="crit-nav" aria-label="Criteria">
          {CRITERIA.map((k, j) => (
            <Link key={k.key} to={`/applicant/credentials/add/${k.key}`} className={k.key === criterion ? 'active' : ''} aria-current={k.key === criterion ? 'page' : undefined}>
              <strong>{ROMAN[j]}. {k.label}</strong>
              <span className="small muted">{fmt(pts.rows[j].weighted)} weighted pts</span>
            </Link>
          ))}
        </nav>
        <Card title="Your credentials">
          <p className="small muted">{meta.hint}</p>
          {items.length === 0 && <p className="muted">No credentials added yet.</p>}
          {items.map((it) => {
            const fb = fbs.find((x) => x.itemId === `cred-${it.id}`);
            return (
              <div key={it.id} className={`rev-item${fb ? ' doc-fix' : ''}`}>
                <div className="row-between">
                  <div>
                    <strong>{it.title}</strong>
                    <p className="small muted">{it.reused ? 'Reused from a BOR-approved evaluation' : [it.type, fmtDate(it.date)].filter(Boolean).join(' · ')}</p>
                  </div>
                  <div className="row">
                    {fb && <Badge tone="yellow">Needs correction</Badge>}
                    {it.reused && <Badge tone="blue">Reused · BOR-approved</Badge>}
                    <span className="pts-box"><strong>{fmt(it.points)}</strong><span className="small muted">pts · computed</span></span>
                  </div>
                </div>
                <div className="doc-row">
                  <div className="item-main"><p className="small link">{it.reused ? `Attached: ${journey.borForm?.file?.name || 'BOR-approved form missing'}` : `Attached: ${it.file?.name || 'no file'}`}</p></div>
                  {canEdit && fb && !it.reused && (
                    <label className="btn btn-secondary btn-sm">
                      Replace file
                      <input type="file" accept=".pdf,.jpg,.jpeg,.png" hidden onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (!file) return; const m = validateFile(file); setFileErr(m); if (!m) actions.replaceCredentialFile(applicant.id, it.id, { name: file.name, size: file.size }); }} />
                    </label>
                  )}
                  {canEdit && !isOpen && <Button size="sm" variant="ghost" aria-label={`Remove ${it.title}`} onClick={() => actions.removeCredential(applicant.id, it.id)}>Remove</Button>}
                </div>
                {fb && <p className="small">Evaluator: &quot;{fb.note}&quot;</p>}
              </div>
            );
          })}
          {canEdit && !isOpen && (
            <div className="row">
              <Button variant="secondary" onClick={() => setAdding(true)} disabled={types.length === 0}>+ Add credential</Button>
              <Button variant="secondary" onClick={() => setReusing(true)}>Reuse BOR-approved credentials</Button>
            </div>
          )}
          {canEdit && types.length === 0 && <p className="small muted">All credential types in this criterion are retired.</p>}
        </Card>
        <aside className="stack">
          <Card title="Points for this criterion">
            <p className="small muted">Computed by the system. You can&apos;t edit points.</p>
            <KV items={[['Raw points', fmt(row.raw)], [`Weight (${applicant.appliedRank})`, String(row.weight)], ['Weighted points', fmt(row.weighted)]]} />
          </Card>
          <Card title="Submission">
            <KV items={[[isOpen ? 'Revision deadline' : 'Deadline', deadline], ['Status', <Badge key="s" tone={STATUS_TONE[status]}>{status}</Badge>], isOpen ? ['To fix', `${fbs.length} credential${fbs.length > 1 ? 's' : ''}`] : ['Last saved', draftMsg || (journey.draftSaved ? 'Draft saved' : 'Not saved yet')]]} />
            <div className="stack">
              <Button disabled={!canEdit || journey.credentials.length === 0 || missingBor} onClick={() => setConfirm(true)}>{isOpen ? 'Resubmit credentials' : 'Submit credentials'}</Button>
              {!journey.credsSubmitted && <Button variant="secondary" disabled={!canEdit} onClick={() => { actions.saveDraft(applicant.id); setDraftMsg(stamp()); }}>Save draft</Button>}
            </div>
            <p className="small muted">{missingBor ? 'Attach the BOR-approved form to submit reused credentials.' : isOpen ? 'Only credentials marked Needs correction can be changed. Your resubmission is logged.' : 'Points update when you save or submit.'}</p>
          </Card>
        </aside>
      </div>
      {reusing && <ReuseDialog onClose={() => setReusing(false)} />}
      {added && <Notice title="Credential added" onClose={() => setAdded(false)}>Your credential was saved as a draft and the points were updated. Add more, or submit all when you are ready.</Notice>}
      {adding && (
        <Modal title="Add credential" onClose={() => setAdding(false)} actions={<><Button onClick={add}>Add credential</Button><Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button></>}>
          <p className="small muted">{ROMAN[i]}. {meta.label} · CAPP Form 3, section {ROMAN[i]}</p>
          <Select label="Credential type *" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} options={types.map((t, j) => ({ value: String(j), label: t.label }))} />
          <Input label="Title *" value={f.title} error={errs.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <Input label="Date on the document *" type="date" value={f.date} error={errs.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          <FilePicker label="Supporting document *" value={f.file} error={errs.file} onChange={(v) => { setF({ ...f, file: v }); setErrs({ ...errs, file: '' }); }} />
          <div className="pts-preview"><span>Points preview<br /><span className="small muted">Raw points for this type, computed on save</span></span><strong>{fmt(types[Number(f.type)]?.points)}</strong></div>
          <p className="small muted">Saved as part of your draft. It is not submitted until you click Submit credentials.</p>
        </Modal>
      )}
      {confirm && (
        <Confirm title={isOpen ? 'Resubmit your credentials?' : 'Submit your credentials?'} confirmLabel="Submit" onCancel={() => setConfirm(false)} onConfirm={() => { actions.submitCredentials(applicant.id); setConfirm(false); setDone(isOpen ? 'resubmitted' : 'submitted'); }}>
          Your points are computed automatically after you submit.
        </Confirm>
      )}
      {done && <Notice title={`Credentials ${done}`} onClose={() => setDone(false)}>{done === 'resubmitted' ? 'Your evaluator will review the updated credentials.' : 'Your points are computed automatically. Your evaluator will review the credentials.'}</Notice>}
    </>
  );
}

// A15/A16 · Reuse credentials from the last BOR-approved evaluation. One form covers all of them.
export function ReuseDialog({ onClose }) {
  const { actions, applicant, journey, feedback, credsOpen, closed } = useMine();
  const taken = journey.credentials.map((x) => x.reuseId);
  const free = PAST_EVALUATION.items.filter((x) => !taken.includes(x.reuseId));
  const [sel, setSel] = useState(free.map((x) => x.reuseId));
  const [file, setFile] = useState(journey.borForm?.file || null);
  const [err, setErr] = useState('');
  const [step, setStep] = useState('form');
  const isOpen = feedback.some((x) => !x.resolved && x.itemId.startsWith('cred'));
  if (step === 'done') return <Notice title="Documents attached" onClose={onClose}>Your evaluator will verify the reused documents.</Notice>;
  if (!credsOpen || isOpen || journey.credsSubmitted || closed) return null;
  const toggle = (id) => { setErr(''); setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]); };
  function submit() {
    if (!file) return setErr('missing');
    if (!sel.length && !journey.credentials.some((x) => x.reused)) return setErr('Select at least one credential to reuse.');
    setStep('confirm');
  }
  if (step === 'confirm') {
    return (
      <Confirm title="Attach the selected documents?" confirmLabel="Attach" onCancel={() => setStep('form')} onConfirm={() => { actions.reuseCredentials(applicant.id, PAST_EVALUATION.items.filter((x) => sel.includes(x.reuseId)), { file, number: PAST_EVALUATION.number, date: PAST_EVALUATION.date }); setStep('done'); }}>
        Your evaluator will verify the reused documents.
      </Confirm>
    );
  }
  return (
    <Modal title="Reuse BOR-approved credentials" onClose={onClose} actions={<><Button onClick={submit}>{sel.length ? `Reuse ${sel.length} credential${sel.length > 1 ? 's' : ''}` : 'Save BOR form'}</Button><Button variant="ghost" onClick={onClose}>Cancel</Button></>}>
      <p className="small muted">Choose which credentials from your last BOR-approved evaluation to bring in.</p>
      {err === 'missing' && <Banner tone="error" title="BOR-approved form missing">Upload the BOR-approved form to reuse the credentials you picked. Without it, the reuse is rejected and nothing is added.</Banner>}
      <div className="quote"><strong>Last BOR-approved evaluation: {PAST_EVALUATION.ay}</strong><br /><span className="small muted">BOR Resolution {PAST_EVALUATION.number} · Date evaluated: {fmtDate(PAST_EVALUATION.date)} · Rank: {PAST_EVALUATION.rank}</span></div>
      <FilePicker label="BOR-approved form *" value={file} error={err === 'missing' ? 'Required · not attached. Upload the form to continue.' : ''} hint="Upload it once. It covers every credential you pick below." onChange={(v) => { setFile(v); setErr(''); }} />
      <p><strong>Choose credentials to reuse ({sel.length} of {free.length} selected)</strong></p>
      {free.length === 0 && <p className="small muted">You already added every credential from this evaluation.</p>}
      {free.map((x) => (
        <label key={x.reuseId} className={`item${sel.includes(x.reuseId) ? ' selected' : ''}`}>
          <input type="checkbox" checked={sel.includes(x.reuseId)} onChange={() => toggle(x.reuseId)} />
          <span className="item-main"><strong>{x.title}</strong><span className="small muted">{CRITERIA.find((k) => k.key === x.criterion)?.label} · {fmt(x.points)} raw points</span></span>
        </label>
      ))}
      {err && err !== 'missing' && <p className="small error-text">{err}</p>}
      <p className="small muted">Selected ones are added as Reused and can&apos;t be edited. Saved to your draft, not submitted.</p>
    </Modal>
  );
}