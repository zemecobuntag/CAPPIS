import { useState } from 'react';
import { rankOf, appliedOf } from '../../data/mock.js';
import { Link, useNavigate } from 'react-router-dom';
import { BackLink, Badge, Banner, Button, Card, Check, Confirm, Input, KV, Notice, PageHeader, Select, validateFile } from '../../components/ui.jsx';
import { APPROVED, RANK_OPTIONS, SEMESTERS, TER_MIN, cfpProblems, reusing, serviceLength, terAverage, terSemesters } from '../../lib/cfp.js';
import { daysLeft, fmtDate, stamp, fmtDeadline } from '../../lib/format.js';
import { useMine, LockedNotice, StageBar, STATUS_TONE } from './shared.jsx';

export function Coa() {
  const { state, actions, applicant, journey, feedback, closed, revClosed, p, cleared } = useMine();
  const [file, setFile] = useState(journey.coaDraft || journey.coa || null);
  const [certified, setCertified] = useState(!!journey.coa);
  const [missing, setMissing] = useState(false);
  const [fileErr, setFileErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const [draftMsg, setDraftMsg] = useState(false);
  const nav = useNavigate();
  const c = state.cycle;
  const fb = feedback.find((f) => !f.resolved && f.itemId.startsWith('coa'));
  const isOpen = !!fb;
  const lockedOut = isOpen ? revClosed : !journey.coa && closed;
  const canEdit = isOpen ? !revClosed : !journey.coa && !closed;
  const status = lockedOut ? 'Not submitted' : isOpen ? 'For Revision' : journey.coa ? 'Submitted' : 'Draft';
  const deadline = fmtDeadline(isOpen ? c.revisionDeadline : c.deadline, isOpen ? c.revisionTime : c.deadlineTime);
  const changed = file && file !== journey.coa;
  const docState = isOpen && !changed ? 'Needs correction' : file ? 'Uploaded' : 'Missing';

  function pick(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const m = validateFile(f);
    setFileErr(m);
    if (!m) { setFile({ name: f.name, size: f.size }); setMissing(false); setDraftMsg(false); }
  }
  function saveDraft() {
    if (!file) return setMissing(true);
    actions.saveCoaDraft(applicant.id, file);
    setDraftMsg(stamp());
  }
  function submit() {
    if (!file || (isOpen && !changed)) return setMissing(true);
    if (!certified) return setFileErr('Tick the box to certify your documents.');
    setConfirm(true);
  }

  return (
    <>
      <p className="crumbs small"><Link to="/applicant/journey">My Promotion Journey</Link> › COA</p>
      <PageHeader title="Certificate of Authenticity (COA)" sub="Stage 1 of 3 · Required documents depend on the rank you apply for" actions={<Badge tone={STATUS_TONE[status]}>{status}</Badge>} />
      <StageBar items={[
        ['COA', lockedOut ? 'Closed' : isOpen ? 'For revision' : journey.coa ? 'Submitted' : 'In progress'],
        ['CFP requirements', p >= 2 ? 'Submitted' : p >= 1 ? 'Open' : 'Locked'],
        ['Credentials', p >= 3 ? 'Submitted' : p >= 2 && cleared ? 'Open' : 'Locked'],
      ]} current={0} />
      {lockedOut ? (
        <Banner tone="error" title={isOpen ? 'Revision closed' : 'Submission closed'}>The deadline was {deadline}. {isOpen ? 'Your correction was not submitted.' : 'Your COA was not submitted, and late submissions are not accepted.'} Contact HRMD if you believe this is an error.</Banner>
      ) : missing ? (
        <Banner tone="error" title="Your COA was not submitted. 1 required document is missing:">• Signed Certificate of Authenticity</Banner>
      ) : draftMsg ? (
        <Banner tone="success" title={`Draft saved at ${draftMsg}`}>Your draft is not submitted yet. Submit your COA before {deadline}.</Banner>
      ) : isOpen ? (
        <Banner tone="warn" title={`Revision requested by ${fb.from} on ${fb.at}`}>Fix the document marked below and resubmit by {deadline}.</Banner>
      ) : journey.coa ? (
        <Banner tone="success" title="COA submitted">CFP requirements are now open. You can change your COA only if your evaluator asks for a correction.</Banner>
      ) : (
        <Banner title={`Submission is open until ${deadline} · ${daysLeft(c.deadline)} days left`}>Submit the COA first. CFP requirements open once your COA is submitted.</Banner>
      )}
      <div className="journey">
        <Card title="Required documents">
          <p className="small muted">Checked against the Rank/Credential Setup for {applicant.appliedRank} · PDF, JPG or PNG, up to 10 MB each</p>
          <div className={`doc-row doc-${docState === 'Missing' ? 'missing' : docState === 'Needs correction' ? 'fix' : 'ok'}`}>
            <div className="item-main">
              <strong>Signed Certificate of Authenticity</strong>
              <p className="small muted">Use the HRMD COA template. Sign every page.</p>
              {file ? <p className="small link">Attached: {file.name}</p> : <p className="small error-text">Missing. Upload this document to submit.</p>}
              {isOpen && <p className="small">Evaluator: &quot;{fb.note}&quot;</p>}
            </div>
            <Badge tone={docState === 'Uploaded' ? 'green' : docState === 'Missing' ? 'red' : 'yellow'}>{docState}</Badge>
            {canEdit && (
              <label className="btn btn-secondary btn-sm">
                {file ? (isOpen ? 'Replace file' : 'Replace') : 'Upload file'}
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={pick} hidden />
              </label>
            )}
          </div>
          {fileErr && <p className="small error-text">{fileErr}</p>}
          <Check checked={certified} onChange={(e) => { setCertified(e.target.checked); setFileErr(''); }}>
            I certify that every document I submit in this promotion cycle is a true copy of the original.
          </Check>
        </Card>
        <Card title={isOpen ? 'Resubmission' : 'Submission'}>
          <KV items={[
            [isOpen ? 'Revision deadline' : 'Deadline', deadline],
            isOpen ? ['To fix', '1 document'] : ['Documents', `${file ? 1 : 0} of 1 uploaded`],
            ['Status', <Badge key="s" tone={STATUS_TONE[status]}>{status}</Badge>],
            journey.coa ? ['Submitted', 'Yes'] : ['Last saved', draftMsg || journey.coaSavedAt || 'Not saved yet'],
          ]} />
          <div className="stack">
            <Button onClick={submit} disabled={!canEdit}>{isOpen ? 'Resubmit COA' : 'Submit COA'}</Button>
            <Button variant="secondary" onClick={saveDraft} disabled={!canEdit}>Save draft</Button>
          </div>
          <p className="small muted">{!canEdit && !journey.coa ? 'Submitting and saving are turned off after the deadline.' : isOpen ? 'Only the document marked Needs correction can be replaced. Your resubmission is logged.' : 'A saved draft is not a submission. Only a submitted COA unlocks the CFP requirements.'}</p>
        </Card>
      </div>
      {confirm && (
        <Confirm title={isOpen ? 'Resubmit your COA?' : 'Submit your COA?'} confirmLabel="Submit" onCancel={() => setConfirm(false)} onConfirm={() => { actions.submitCoa(applicant.id, file); setConfirm(false); setDone(isOpen ? 'resubmitted' : 'submitted'); }}>
          Your evaluator will review it after you submit.
        </Confirm>
      )}
      {done && <Notice title={`COA ${done}`} label="Continue" onClose={() => nav('/applicant/journey')}>{done === 'resubmitted' ? 'Your evaluator will review the updated COA.' : 'Your COA was submitted. The CFP requirements stage opens next.'}</Notice>}
    </>
  );
}

// A10–A12 · CFP requirements (Considerations for Promotion): rows I–IV, rank requirement and BOR form.
const kb = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

// disabled hides the button (locked for good); waiting grays it out (not needed yet).
function Upload({ label, file, onPick, disabled, waiting, missing, missingText }) {
  const [err, setErr] = useState('');
  function pick(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const m = validateFile(f);
    setErr(m);
    if (!m) onPick({ name: f.name, size: f.size });
  }
  return (
    <div className="cfp-field">
      {label && <p className="cfp-label">{label}</p>}
      <div className={`cfp-file${missing && !file ? ' missing' : ''}`}>
        <span className="cfp-file-name">{file ? <>📄 {file.name} · {kb(file.size)}</> : <span className="muted">⬆ No file chosen</span>}</span>
        {file && <Badge tone="green">✓ Uploaded</Badge>}
        {waiting ? <button type="button" className="btn btn-secondary btn-sm" disabled>{file ? 'Replace' : 'Upload file'}</button> : !disabled && (
          <label className="btn btn-secondary btn-sm">
            {file ? 'Replace' : 'Upload file'}
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={pick} hidden aria-label={label || 'Upload file'} />
          </label>
        )}
      </div>
      {err ? <p className="small error-text">{err}</p> : missing && !file && missingText ? <p className="small error-text">{missingText}</p> : null}
    </div>
  );
}

function Row({ n, title, sub, fix, missing, children }) {
  return (
    <section className={`card cfp-row${fix ? ' doc-fix' : missing ? ' doc-missing' : ''}`}>
      {n && <span className="cfp-num">{n}</span>}
      <div className="cfp-body">
        <div><strong>{title}</strong>{sub && <p className="small muted">{sub}</p>}</div>
        {children}
      </div>
    </section>
  );
}

function RankOption({ o, e, set, edit, fix, f }) {
  const [q, setQ] = useState('');
  const on = !!e.on;
  const mode = e.mode || 'new';
  const entries = e.entries?.length ? e.entries : Array.from({ length: o.need }, () => ({}));
  const done = mode === 'reuse' ? (e.reuse || []).length : entries.filter((x) => x.title?.trim() && x.file).length;
  const takenElsewhere = RANK_OPTIONS.filter((x) => x.key !== o.key).flatMap((x) => f.rank?.[x.key]?.reuse || []);
  const pool = APPROVED.filter((a) => a.kind === o.kind && a.title.toLowerCase().includes(q.trim().toLowerCase()));
  const picked = (e.reuse || []).map((id) => APPROVED.find((a) => a.id === id)).filter(Boolean);
  const setEntry = (i, patch) => set({ entries: entries.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  function toggle(id) {
    const cur = e.reuse || [];
    if (cur.includes(id)) return set({ reuse: cur.filter((x) => x !== id) });
    set({ reuse: o.need === 1 ? [id] : cur.length < o.need ? [...cur, id] : cur });
  }
  return (
    <div className={`cfp-opt${on ? ' on' : ''}${fix ? ' doc-fix' : ''}`}>
      <div className="row-between">
        <label className="cb">
          <input type="checkbox" checked={on} disabled={!edit} onChange={(ev) => set({ on: ev.target.checked, mode })} />
          <span className="box"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.6 2.6L10 3.4" /></svg></span>
          <span>{o.title}</span>
        </label>
        <span className="row">
          {(o.need > 1 || !on) && <span className="small muted">{on ? done : 0} of {o.need} required</span>}
          {on && (
            <span className="seg" role="group" aria-label="How to add">
              <button type="button" className={mode === 'new' ? 'on' : ''} disabled={!edit} onClick={() => set({ mode: 'new' })}>Upload new</button>
              <button type="button" className={mode === 'reuse' ? 'on' : ''} disabled={!edit} onClick={() => set({ mode: 'reuse' })}>Reuse approved</button>
            </span>
          )}
        </span>
      </div>
      {on && mode === 'reuse' && (
        <div className="stack">
          <p className="cfp-label">Choose an approved credential *</p>
          <input className="filter-input" style={{ width: '100%' }} type="search" placeholder={`Search ${o.noun.toLowerCase()}s by title`} aria-label={`Search ${o.noun.toLowerCase()}s by title`} value={q} onChange={(ev) => setQ(ev.target.value)} disabled={!edit} />
          <div className="cfp-pick">
            <p className="small muted">{o.noun}s · {pool.length} found</p>
            {pool.length === 0 && <p className="small muted">No approved {o.noun.toLowerCase()}s on file. Use Upload new instead.</p>}
            {pool.map((a) => {
              const used = a.used || takenElsewhere.includes(a.id);
              const sel = (e.reuse || []).includes(a.id);
              return (
                <label key={a.id} className={`cfp-pick-row${used ? ' used' : ''}${sel ? ' sel' : ''}`}>
                  <input type={o.need === 1 ? 'radio' : 'checkbox'} name={`reuse-${o.key}`} checked={sel} disabled={!edit || used} onChange={() => toggle(a.id)} />
                  <span className="item-main"><strong className="small">{a.title}</strong><span className="small muted block">{a.meta}</span></span>
                  <Badge tone={used ? 'gray' : a.badge[1]}>{used ? 'Used in another slot' : a.badge[0]}</Badge>
                </label>
              );
            })}
            <div className="row-between"><Link className="link-plain small" to="/applicant/history">+ Add a previously approved credential</Link><Link className="link-plain small" to="/applicant/history">Open Credential History ↗</Link></div>
          </div>
          <div className="cfp-detail small">{picked.length ? picked.map((a) => <p key={a.id}><strong>{a.title}</strong><br />{a.detail || a.meta}<br /><span className="muted">Original document on file · Details are read-only</span></p>) : `Pick a ${o.noun.toLowerCase()} above to see its details. Details of reused credentials are read-only.`}</div>
          <p className="small">Uses the BOR-approved form you upload once at the bottom of this page.</p>
          <p className="small muted">Reused credentials still need to appear on your COA.</p>
        </div>
      )}
      {on && mode === 'new' && (
        <div className="stack">
          {entries.map((x, i) => (
            <div key={i} className="cfp-entry">
              <Input label={`${o.noun}${o.need > 1 || entries.length > 1 ? ` ${i + 1}` : ''} · title *`} placeholder={`${o.noun} title`} value={x.title || ''} disabled={!edit} onChange={(ev) => setEntry(i, { title: ev.target.value })} />
              <div className="cfp-2">
                <Upload label="Proof file *" file={x.file} disabled={!edit} onPick={(file) => setEntry(i, { file })} />
                <Input label="Proof link (optional)" placeholder="https://" value={x.link || ''} disabled={!edit} onChange={(ev) => setEntry(i, { link: ev.target.value })} />
              </div>
            </div>
          ))}
          {edit && <button type="button" className="link-plain small cfp-add" onClick={() => set({ entries: [...entries, {}] })}>+ Add another {o.noun.toLowerCase()}</button>}
        </div>
      )}
    </div>
  );
}

export function Cfp() {
  const { state, actions, applicant, journey, feedback, p, closed, revClosed } = useMine();
  const nav = useNavigate();
  const [f, setF] = useState(journey.cfpDraft || journey.cfp || {});
  const [tried, setTried] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const [draftMsg, setDraftMsg] = useState(false);
  if (p < 1) return <><BackLink to="/applicant/journey">My Promotion Journey</BackLink><LockedNotice text="Submit your COA first. This stage opens after your COA is submitted." /></>;
  const c = state.cycle;
  const fbs = feedback.filter((x) => !x.resolved && x.itemId.startsWith('cfp-'));
  const isOpen = fbs.length > 0;
  const general = fbs.some((x) => x.itemId === 'cfp-screening');
  const noteOf = (key) => fbs.find((x) => x.itemId === `cfp-${key}`);
  const lockedOut = isOpen ? revClosed : !journey.cfp && closed;
  const canEdit = (key) => (isOpen ? (general || !!noteOf(key)) && !revClosed : !journey.cfp && !closed);
  const status = lockedOut ? 'Not submitted' : isOpen ? 'For Revision' : journey.cfp ? 'Submitted' : 'Draft';
  const deadline = fmtDeadline(isOpen ? c.revisionDeadline : c.deadline, isOpen ? c.revisionTime : c.deadlineTime);
  const problems = cfpProblems(f);
  const bad = new Set(tried ? problems.map(([k]) => k) : []);
  const reuse = reusing(f);
  const len = serviceLength(f.service?.start);
  const avg = terAverage(f.ter?.scores);
  const sems = terSemesters(c.ay);
  const years = [0, 1].map((k) => { const y = Number(String(c.ay).match(/\d{4}/)?.[0] || 2026) - k; return `${y}–${y + 1}`; });

  const put = (key, patch) => { setF((cur) => ({ ...cur, [key]: { ...cur[key], ...patch } })); setDraftMsg(false); };
  const putFile = (key, i) => (file) => { setF((cur) => { const files = [...(cur[key]?.files || [])]; files[i] = file; return { ...cur, [key]: { ...cur[key], files } }; }); setDraftMsg(false); };
  const putRank = (k) => (patch) => { setF((cur) => ({ ...cur, rank: { ...cur.rank, [k]: { ...cur.rank?.[k], ...patch } } })); setDraftMsg(false); };
  const setTer = (i) => (e) => { const scores = [...(f.ter?.scores || ['', '', '', ''])]; scores[i] = e.target.value; put('ter', { scores }); };
  const fixNote = (key) => { const fb = noteOf(key); return fb && <div className="cfp-note"><strong className="small">Needs correction · {fb.from}</strong><p className="small">{fb.note}</p></div>; };
  const sub = (text, key) => `${text}${noteOf(key) ? ' · Needs correction' : ''}`;
  const bor = APPROVED.find((a) => reuse.some((o) => (f.rank[o.key].reuse || []).includes(a.id)));

  function saveDraft() {
    actions.saveCfpDraft(applicant.id, f);
    setDraftMsg(stamp());
  }
  function submit() {
    setTried(true);
    if (problems.length) { if (!isOpen) actions.saveCfpDraft(applicant.id, f); window.scrollTo?.(0, 0); return; }
    setConfirm(true);
  }

  return (
    <>
      <p className="crumbs small"><Link to="/applicant/journey">My Promotion Journey</Link> › CFP requirements</p>
      <PageHeader title="CFP requirements" sub={`Stage 2 of 3 · Considerations for Promotion · ${rankOf(applicant)} applying for ${appliedOf(applicant)}`} actions={<Badge tone={STATUS_TONE[status]}>{status}</Badge>} />
      <StageBar items={[
        ['COA', isOpen ? 'Accepted' : 'Submitted'],
        ['CFP requirements', lockedOut ? 'Closed' : isOpen ? 'For revision' : journey.cfp ? 'Submitted' : 'In progress'],
        ['Credentials', p >= 3 ? 'Submitted' : 'Locked'],
      ]} current={1} />
      {lockedOut ? (
        <Banner tone="error" title={isOpen ? 'Revision closed' : 'Submission closed'}>The deadline was {deadline}. {isOpen ? 'Your correction was not submitted.' : 'Your CFP requirements were not submitted, and late submissions are not accepted.'} Contact HRMD if you believe this is an error.</Banner>
      ) : tried && problems.length ? (
        <Banner tone="error" title={`Your CFP requirements were not submitted. ${problems.length} required item${problems.length > 1 ? 's are' : ' is'} missing:`}>
          {problems.map(([, t]) => <span key={t} className="block">• {t}</span>)}
        </Banner>
      ) : draftMsg ? (
        <Banner tone="success" title={`Draft saved at ${draftMsg}`}>Your draft is not submitted yet. Submit your CFP requirements before {deadline}.</Banner>
      ) : isOpen ? (
        <Banner tone="warn" title={`Revision requested by ${fbs[0].from} on ${fbs[0].at}`}>Fix the item{fbs.length > 1 ? 's' : ''} marked below and resubmit by {deadline}.{general ? ` "${fbs[0].note}"` : ' The other items are locked.'}</Banner>
      ) : journey.cfp ? (
        <Banner tone="success" title="CFP requirements submitted">Your evaluator reviews them next. Credentials open once you get a Passed CFP outcome.</Banner>
      ) : !problems.length ? (
        <Banner tone="success" title="Everything required is filled in. Check it, then submit." />
      ) : (
        <Banner title={`Submission closes ${deadline} · ${daysLeft(c.deadline)} days left`}>Complete every item below. Save a draft any time; only Submit sends it for evaluation.</Banner>
      )}

      <Row n="I" title="Permanent status or an itemized position" sub={sub('At least permanent status, or occupying an itemized position', 'appointment')} fix={noteOf('appointment')} missing={bad.has('appointment')}>
        <div className="cfp-2">
          <Upload label="Copy of the appointment *" file={f.appointment?.files?.[0]} disabled={!canEdit('appointment')} onPick={putFile('appointment', 0)} missing={bad.has('appointment')} missingText="Missing. Upload your appointment to submit." />
          <Upload label="Service record *" file={f.appointment?.files?.[1]} disabled={!canEdit('appointment')} onPick={putFile('appointment', 1)} missing={bad.has('appointment')} missingText="Missing. Upload your service record to submit." />
        </div>
        {fixNote('appointment')}
      </Row>

      <Row n="II" title="At least two years of service" sub={sub('Computed from your service record, no second upload needed', 'service')} fix={noteOf('service')} missing={bad.has('service')}>
        <div className="cfp-2">
          <Input label="Start date of service *" type="date" value={f.service?.start || ''} disabled={!canEdit('service')} onChange={(e) => put('service', { start: e.target.value })} error={bad.has('service') ? (f.service?.start ? (len ? 'Needs at least 2 years of service.' : 'Enter a valid date, not in the future.') : 'Enter your start date of service.') : undefined} />
          <div className="cfp-field">
            <p className="cfp-label">Length of service <span className="tag">Uses row I record</span></p>
            <p className="cfp-computed">{len ? <>{len.text} as of {fmtDate(new Date().toISOString().slice(0, 10))} · <span className={len.meets ? 'ok-text' : 'error-text'}>{len.meets ? '✓ meets 2 years' : '✗ needs 2 years'}</span></> : <span className="muted">Appears here after you enter the start date</span>}</p>
          </div>
        </div>
        {fixNote('service')}
      </Row>

      <Row n="III" title="At least three (3) units" sub={sub('Teaching load at the time of evaluation, current semester', 'units')} fix={noteOf('units')} missing={bad.has('units')}>
        <div className="cfp-3">
          <Input label="Units *" type="number" min="0" step="0.5" placeholder="e.g. 3" value={f.units?.units || ''} disabled={!canEdit('units')} onChange={(e) => put('units', { units: e.target.value })} error={bad.has('units') && !(Number(f.units?.units) >= 3) ? 'At least 3 units.' : undefined} />
          <Select label="Semester *" value={f.units?.semester || ''} disabled={!canEdit('units')} onChange={(e) => put('units', { semester: e.target.value })} options={[{ value: '', label: 'Choose' }, ...SEMESTERS]} error={bad.has('units') && !f.units?.semester ? 'Choose the semester.' : undefined} />
          <Select label="School year *" value={f.units?.year || ''} disabled={!canEdit('units')} onChange={(e) => put('units', { year: e.target.value })} options={[{ value: '', label: 'Choose' }, ...years]} error={bad.has('units') && !f.units?.year ? 'Choose the school year.' : undefined} />
        </div>
        <Upload label="Report on faculty teaching load (FTL) *" file={f.units?.files?.[0]} disabled={!canEdit('units')} onPick={putFile('units', 0)} missing={bad.has('units')} missingText="Missing. Upload your FTL to submit." />
        {fixNote('units')}
      </Row>

      <Row n="IV" title="Satisfy at least one route" sub={sub('You can complete more than one. Route 3 is open here.', 'ter')} fix={noteOf('ter')} missing={bad.has('ter')}>
        <div className="chips">
          <span className="chip chip-off">1 Authorized degree</span>
          <span className="chip chip-off">2 Degree on your own time</span>
          <span className="chip on">3 TER, 4 semesters</span>
        </div>
        <p className="cfp-label">TER for the last four semesters *</p>
        <div className="cfp-4">
          {sems.map((s, i) => <Input key={s} label={s} type="number" min="0" max="100" step="0.01" placeholder="Enter TER" value={f.ter?.scores?.[i] ?? ''} disabled={!canEdit('ter')} onChange={setTer(i)} />)}
        </div>
        <p className="cfp-computed">{avg === null ? <span className={bad.has('ter') ? 'error-text' : 'muted'}>Average appears here · needs Very Satisfactory ({TER_MIN}+)</span> : <>Average {avg.toFixed(2)} · <span className={avg >= TER_MIN ? 'ok-text' : 'error-text'}>{avg >= TER_MIN ? `✓ meets Very Satisfactory (${TER_MIN}+)` : `✗ needs Very Satisfactory (${TER_MIN}+)`}</span></>}</p>
        <Upload label="Report of TER *" file={f.ter?.files?.[0]} disabled={!canEdit('ter')} onPick={putFile('ter', 0)} missing={bad.has('ter')} missingText="Missing. Upload your report of TER to submit." />
        {fixNote('ter')}
        <div className={`cfp-rank${bad.has('rank') ? ' doc-missing' : ''}`}>
          <strong>Rank requirement for {applicant.appliedRank} *</strong>
          <p className="small muted">Pick at least one option and complete it. You can pick more than one.</p>
          {bad.has('rank') && <p className="small error-text">{problems.find(([k]) => k === 'rank')?.[1]}</p>}
          {RANK_OPTIONS.map((o) => (
            <div key={o.key}>
              <RankOption o={o} e={f.rank?.[o.key] || {}} f={f} set={putRank(o.key)} edit={canEdit(`rank-${o.key}`)} fix={noteOf(`rank-${o.key}`)} />
              {fixNote(`rank-${o.key}`)}
            </div>
          ))}
        </div>
      </Row>

      <Row n="📎" title="BOR-approved form *" sub="Needed only if any option above is set to Reuse approved. Upload it once: one file covers every credential you reuse from that evaluation, here and in Credentials." fix={noteOf('bor')} missing={bad.has('bor')}>
        <Upload file={f.bor?.file} waiting={!reuse.length && !noteOf('bor') && canEdit('bor')} disabled={!(noteOf('bor') ? canEdit('bor') : reuse.some((o) => canEdit(`rank-${o.key}`)))} onPick={(file) => put('bor', { file })} missing={bad.has('bor')} missingText={`Form missing. Upload the BOR-approved form${bor ? ` for ${bor.res.split(',')[0]}` : ''} to reuse your ${reuse[0]?.noun.toLowerCase() || 'credential'}.`} />
        <p className="small muted">{reuse.length ? `Reuse approved is on for: ${reuse.map((o) => o.title).join(', ')}` : 'Not needed yet: no option is set to Reuse approved.'}</p>
        {fixNote('bor')}
      </Row>

      {!lockedOut && (isOpen || !journey.cfp) && (
        <div className="row cfp-actions">
          {!isOpen && <Button variant="secondary" onClick={saveDraft}>Save draft</Button>}
          <Button onClick={submit}>{isOpen ? 'Resubmit CFP requirements' : 'Submit CFP requirements'}</Button>
          <span className="small muted">{isOpen ? 'Only the item marked Needs correction can be changed. Your resubmission is logged.' : 'On submit, any required field that is empty turns red. * Required'}</span>
        </div>
      )}
      {lockedOut && <p className="small muted">Submitting and saving are turned off after the deadline.</p>}
      {confirm && (
        <Confirm title={isOpen ? 'Resubmit your CFP requirements?' : 'Submit your CFP requirements?'} confirmLabel={isOpen ? 'Resubmit' : 'Submit'} onCancel={() => setConfirm(false)} onConfirm={() => { actions.submitCfp(applicant.id, f); setConfirm(false); setDone(isOpen ? 'resubmitted' : 'submitted'); }}>
          {isOpen ? 'Your evaluator will review the updated requirements.' : 'Your evaluator will review the requirements after you submit.'}
        </Confirm>
      )}
      {done && <Notice title={`CFP requirements ${done}`} onClose={() => nav('/applicant/journey')}>{done === 'resubmitted' ? 'Your evaluator will review the updated requirements.' : 'Your evaluator will review the requirements.'}</Notice>}
    </>
  );
}