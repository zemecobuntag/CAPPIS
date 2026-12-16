import { useState } from 'react';
import { rankOf, appliedOf } from '../../data/mock.js';
import { Link, useParams } from 'react-router-dom';
import { BackLink, Badge, Banner, Button, Card, Confirm, Empty, FilePicker, KV, Modal, Notice, PageHeader, Select, Input, validateFile } from '../../components/ui.jsx';
import { fmtDate, stamp, fmtDeadline } from '../../lib/format.js';
import { CREDENTIAL_TYPES, CRITERIA, computePoints, fmt, pickableTypes, projectedRank, sumRaw } from '../../lib/points.js';
import { useMine, LockedNotice, PAST_EVALUATION, StageBar, STATUS_TONE } from './shared.jsx';

// A13–A17 · Credentials: the seven ISRP criteria on one page (Figma A13). Each credential is uploaded new or reused from a BOR-approved evaluation.
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const SECTION = {
  education: ['Educ.', 'Degrees and honors · CAPP Form 3, section I'],
  experience: ['Work', 'Teaching, research, extension and other work · section II'],
  productivity: ['Prod.', 'Books, articles, research, inventions, papers read · section III'],
  teaching: ['TER', 'TER for the last four semesters · section IV'],
  growth: ['Prof. growth', 'Board exams, eligibility, trainings · section V'],
  institutional: ['Inst. service', 'Committees and designations · section VI'],
  extension: ['Ext.', 'Extension activities and projects · section VII'],
};
const kbs = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

function FileSlot({ label, file, onPick, missing }) {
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
        <span className="cfp-file-name">{file ? <>📄 {file.name} · {kbs(file.size)}</> : <span className="muted">⬆ No file chosen</span>}</span>
        {file && <Badge tone="green">✓ Uploaded</Badge>}
        <label className="btn btn-secondary btn-sm">{file ? 'Replace' : 'Upload file'}<input type="file" accept=".pdf,.jpg,.jpeg,.png" hidden onChange={pick} aria-label={label || 'Upload file'} /></label>
      </div>
      {err && <p className="small error-text">{err}</p>}
    </div>
  );
}

// "Credential N" form inside a criterion: Upload new or Reuse approved (TER can't be reused).
function NewCredential({ k, n, types, taken, onSave, onCancel, initial, onRemove }) {
  const canReuse = k !== 'teaching';
  const pool = PAST_EVALUATION.items.filter((x) => x.criterion === k);
  const typeIndex = initial && !initial.reused ? types.findIndex((x) => x.label === initial.type) : -1;
  const [mode, setMode] = useState(initial?.reused ? 'reuse' : 'new');
  const [f, setF] = useState(initial && !initial.reused
    ? { type: typeIndex >= 0 ? String(typeIndex) : '', title: initial.title || '', date: initial.date || '', file: initial.file || null, pages: initial.pages || '' }
    : { type: '', title: '', date: '', file: null, pages: '' });
  const [pick, setPick] = useState(initial?.reuseId || '');
  const [q, setQ] = useState('');
  const [errs, setErrs] = useState({});
  const t = types[Number(f.type)];
  function save() {
    const er = {};
    if (mode === 'reuse') {
      if (!pick) er.pick = 'Choose an approved credential.';
    } else {
      if (f.type === '') er.type = 'Choose a type.';
      if (!f.title.trim()) er.title = 'Enter a title for this credential.';
      if (!f.date) er.date = 'Choose the date on the document.';
      else if (new Date(`${f.date}T00:00:00`) > new Date()) er.date = 'The date cannot be in the future.';
      if (!f.file) er.file = 'Upload the supporting document.';
    }
    setErrs(er);
    if (Object.keys(er).length) return;
    onSave(mode === 'reuse' ? { reuse: pool.find((x) => x.reuseId === pick) } : { criterion: k, title: f.title.trim(), type: t.label, points: t.points, date: f.date, file: f.file, pages: f.pages.trim() });
  }
  const shown = pool.filter((x) => x.title.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="cfp-opt on">
      <div className="row-between">
        <strong>Credential {n} *</strong>
        {canReuse && (
          <span className="seg" role="group" aria-label="How to add">
            <button type="button" className={mode === 'new' ? 'on' : ''} onClick={() => setMode('new')}>Upload new</button>
            <button type="button" className={mode === 'reuse' ? 'on' : ''} onClick={() => setMode('reuse')}>Reuse approved</button>
          </span>
        )}
      </div>
      {mode === 'new' ? (
        <>
          <Select label="Type of credential *" value={f.type} error={errs.type} onChange={(e) => setF({ ...f, type: e.target.value })} options={[{ value: '', label: 'Choose a type' }, ...types.map((x, j) => ({ value: String(j), label: x.label }))]} />
          <div className="cfp-2">
            <Input label="Title *" placeholder="As written on the document" value={f.title} error={errs.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            <Input label="Date on the document *" type="date" value={f.date} error={errs.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          </div>
          <div className="cfp-2">
            <div>
              <FileSlot label="Supporting documents *" file={f.file} missing={!!errs.file} onPick={(file) => { setF({ ...f, file }); setErrs({ ...errs, file: '' }); }} />
              {errs.file && <p className="small error-text">{errs.file}</p>}
            </div>
            <Input label="Page / attachment no." placeholder="e.g. p. 4–5" value={f.pages} onChange={(e) => setF({ ...f, pages: e.target.value })} />
          </div>
          <p className="small muted">Points preview: {t ? `${fmt(t.points)} raw points for this type` : 'choose a type first'}</p>
        </>
      ) : (
        <div className="stack">
          <p className="cfp-label">Choose an approved credential *</p>
          <input className="filter-input" style={{ width: '100%' }} type="search" placeholder="Search by title" aria-label="Search approved credentials by title" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="cfp-pick">
            <p className="small muted">{SECTION[k][1].split(' · ')[0]} · {shown.length} found</p>
            {shown.length === 0 && <p className="small muted">No approved credentials for this criterion. Use Upload new instead.</p>}
            {shown.map((x) => {
              const used = taken.includes(x.reuseId);
              return (
                <label key={x.reuseId} className={`cfp-pick-row${used ? ' used' : ''}${pick === x.reuseId ? ' sel' : ''}`}>
                  <input type="radio" name={`reuse-${k}`} checked={pick === x.reuseId} disabled={used} onChange={() => setPick(x.reuseId)} />
                  <span className="item-main"><strong className="small">{x.title}</strong><span className="small muted block">Approved for {PAST_EVALUATION.rank} · BOR Resolution {PAST_EVALUATION.number}, {fmtDate(PAST_EVALUATION.date)} · {fmt(x.points)} raw pts</span></span>
                  <Badge tone={used ? 'gray' : 'green'}>{used ? 'Used in another slot' : 'Confirmed'}</Badge>
                </label>
              );
            })}
            <div className="row-between"><Link className="link-plain small" to="/applicant/history">+ Add a previously approved credential</Link><Link className="link-plain small" to="/applicant/history">Open Credential History ↗</Link></div>
          </div>
          {errs.pick && <p className="small error-text">{errs.pick}</p>}
          <p className="small">Uses the BOR-approved form you upload once at the bottom of this page.</p>
          <p className="small muted">Reused credentials still need to appear on your COA.</p>
        </div>
      )}
      <div className="row">{initial && <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>}<Button variant="ghost" size="sm" onClick={onRemove || onCancel}>Remove</Button><Button size="sm" onClick={save}>Save credential</Button><span className="small muted">Points are computed on save</span></div>
    </div>
  );
}

export function Credentials() {
  const { state, actions, applicant, journey, feedback, p, credsOpen, closed, revClosed } = useMine();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const [draftMsg, setDraftMsg] = useState('');
  const [adding, setAdding] = useState(null);
  const [editing, setEditing] = useState(null);
  const [tried, setTried] = useState(false);
  const [fileErr, setFileErr] = useState('');
  if (!credsOpen) return <><p className="crumbs small"><Link to="/applicant/journey">My Promotion Journey</Link> › Credentials</p><PageHeader title="Credentials" /><LockedNotice text={p < 2 ? 'Submit your CFP requirements first.' : 'Your evaluator must record a Passed CFP outcome first. This stage opens after that.'} /></>;
  const c = state.cycle;
  const fbs = feedback.filter((x) => !x.resolved && x.itemId.startsWith('cred'));
  const isOpen = fbs.length > 0;
  const noteOf = (id) => fbs.find((x) => x.itemId === `cred-${id}`);
  const lockedOut = isOpen ? revClosed : !journey.credsSubmitted && closed;
  const canEdit = isOpen ? !revClosed : !journey.credsSubmitted && !closed;
  const status = lockedOut ? 'Not submitted' : isOpen ? 'For Revision' : journey.credsSubmitted ? 'Submitted' : 'Draft';
  const deadline = fmtDeadline(isOpen ? c.revisionDeadline : c.deadline, isOpen ? c.revisionTime : c.deadlineTime);
  const reused = journey.credentials.filter((x) => x.reused);
  const missingBor = reused.length > 0 && !journey.borForm;
  const pts = computePoints(sumRaw(journey.credentials), applicant.appliedRank, state.setup);
  const taken = journey.credentials.map((x) => x.reuseId).filter(Boolean);
  const types = (k) => pickableTypes(state.setup.types?.[k] ?? CREDENTIAL_TYPES[k] ?? [], state.cycle.ay);
  const label = (x) => `${CRITERIA.find((k) => k.key === x.criterion)?.label}: ${x.title}`;

  function saveNew(k, v) {
    // Editing replaces the old entry (Figma "Edit"); the order of credentials is not meaningful.
    if (editing) actions.removeCredential(applicant.id, editing);
    if (v.reuse) actions.reuseCredential(applicant.id, v.reuse);
    else actions.addCredential(applicant.id, v);
    setAdding(null);
    setEditing(null);
    setDraftMsg('');
  }
  function submit() {
    setTried(true);
    if (!journey.credentials.length || missingBor) { window.scrollTo?.(0, 0); return; }
    setConfirm(true);
  }

  return (
    <>
      <p className="crumbs small"><Link to="/applicant/journey">My Promotion Journey</Link> › Credentials</p>
      <PageHeader title="Credentials" sub={`Stage 3 of 3 · Seven ISRP criteria · ${rankOf(applicant)} applying for ${appliedOf(applicant)}`} actions={<Badge tone={STATUS_TONE[status]}>{status}</Badge>} />
      <StageBar items={[['COA', 'Accepted'], ['CFP requirements', 'Accepted'], ['Credentials', lockedOut ? 'Closed' : isOpen ? 'For revision' : journey.credsSubmitted ? 'Submitted' : 'In progress']]} current={2} />
      {lockedOut ? (
        <Banner tone="error" title={isOpen ? 'Revision closed' : 'Submission closed'}>The deadline was {deadline}. Late submissions are not accepted. Contact HRMD if you believe this is an error.</Banner>
      ) : tried && missingBor ? (
        <Banner tone="error" title="Your credentials were not submitted. The BOR-approved form is missing.">{reused.map(label).join(', ')} {reused.length > 1 ? 'are' : 'is'} set to Reuse approved. Upload the BOR-approved form for BOR Resolution {PAST_EVALUATION.number} at the bottom of this page, then submit again.</Banner>
      ) : tried && !journey.credentials.length ? (
        <Banner tone="error" title="Your credentials were not submitted.">Add at least one credential, then submit again.</Banner>
      ) : draftMsg ? (
        <Banner tone="success" title={`Draft saved at ${draftMsg}`}>Your draft is not submitted yet. Submit your credentials before {deadline}.</Banner>
      ) : isOpen ? (
        <Banner tone="warn" title={`Revision requested by ${fbs[0].from} on ${fbs[0].at}`}>Fix the {fbs.length} credential{fbs.length > 1 ? 's' : ''} marked below and resubmit by {deadline}. Points are recomputed when you resubmit.</Banner>
      ) : journey.credsSubmitted ? (
        <Banner tone="success" title="Credentials submitted">Your evaluator is reviewing them. You cannot add or remove credentials now.</Banner>
      ) : journey.credentials.length ? (
        <Banner title={`Credentials are open until ${deadline}.`}>Check your credentials, then submit. Points are computed by the system and can&apos;t be edited.</Banner>
      ) : (
        <Banner title={`CFP requirements accepted. Credentials are open until ${deadline}.`}>Add your credentials under each criterion. For each one, upload a new credential or reuse one the BOR already approved. Points are computed by the system when you save.</Banner>
      )}
      {fileErr && <Banner tone="error">{fileErr}</Banner>}

      <section className="card cred-total">
        <div className="cred-total-nums">
          <div><p className="small muted">Total so far</p><strong className="rank-big">{fmt(pts.total)}</strong></div>
          <div><p className="small muted">Projected rank</p><strong className="link">{projectedRank(pts.total, state.setup)}</strong></div>
        </div>
        <div className="chips cred-chips">{CRITERIA.map((k, i) => <span key={k.key} className="chip">{ROMAN[i]}. {SECTION[k.key][0]} {fmt(pts.rows[i].weighted)}</span>)}</div>
      </section>

      {CRITERIA.map((k, i) => {
        const items = journey.credentials.filter((x) => x.criterion === k.key);
        return (
          <section key={k.key} className="card cfp-row">
            <span className="cfp-num">{ROMAN[i]}</span>
            <div className="cfp-body">
              <div className="row-between">
                <div><strong>{k.label}</strong><p className="small muted">{SECTION[k.key][1]}</p></div>
                <span className="small muted">weighted pts <strong>{fmt(pts.rows[i].weighted)}</strong></span>
              </div>
              {items.length === 0 && adding !== k.key && <p className="small muted">No credentials added yet.</p>}
              {items.map((it) => {
                const fb = noteOf(it.id);
                if (editing === it.id) return <NewCredential key={it.id} k={k.key} n={items.indexOf(it) + 1} initial={it} types={types(k.key)} taken={taken.filter((x) => x !== it.reuseId)} onSave={(v) => saveNew(k.key, v)} onCancel={() => setEditing(null)} onRemove={() => { actions.removeCredential(applicant.id, it.id); setEditing(null); }} />;
                return (
                  <div key={it.id} className={`cred-item${fb ? ' doc-fix' : ''}`}>
                    <div className="row-between">
                      <strong className="small">{it.reused ? it.title : `${it.type}: ${it.title}`}</strong>
                      <span className="row">
                        <Badge tone={fb ? 'yellow' : it.reused ? 'blue' : 'green'}>{fb ? 'Needs correction' : it.reused ? 'Reused' : 'Uploaded'}</Badge>
                        <strong className="small">{fmt(it.points)}</strong>
                        {canEdit && !isOpen && <Button size="sm" variant="ghost" aria-label={`Edit ${it.title}`} onClick={() => { setAdding(null); setEditing(it.id); }}>Edit</Button>}
                        {canEdit && fb && !it.reused && (
                          <label className="btn btn-secondary btn-sm">Replace file<input type="file" accept=".pdf,.jpg,.jpeg,.png" hidden onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (!file) return; const m = validateFile(file); setFileErr(m); if (!m) actions.replaceCredentialFile(applicant.id, it.id, { name: file.name, size: file.size }); }} /></label>
                        )}
                      </span>
                    </div>
                    <p className="small muted">{it.reused ? `Reused · approved for ${PAST_EVALUATION.rank}, BOR Resolution ${PAST_EVALUATION.number}, ${fmtDate(PAST_EVALUATION.date)}` : [fmtDate(it.date), it.file?.name, it.pages].filter(Boolean).join(' · ')}</p>
                    {fb && <div className="cfp-note"><strong className="small">Needs correction · {fb.from}, {fb.at}</strong><p className="small">&quot;{fb.note}&quot;</p></div>}
                  </div>
                );
              })}
              {adding === k.key && <NewCredential k={k.key} n={items.length + 1} types={types(k.key)} taken={taken} onSave={(v) => saveNew(k.key, v)} onCancel={() => setAdding(null)} />}
              {k.key === 'teaching' && <p className="small muted">TER is rated every semester, so it can&apos;t be reused.</p>}
              {canEdit && !isOpen && adding !== k.key && <Button size="sm" variant="secondary" className="cred-add" disabled={types(k.key).length === 0} onClick={() => { setEditing(null); setAdding(k.key); }}>+ Add credential</Button>}
            </div>
          </section>
        );
      })}

      <section className={`card cfp-row${tried && missingBor ? ' doc-missing' : ''}`}>
        <span className="cfp-num">📎</span>
        <div className="cfp-body">
          <div><strong>BOR-approved form{reused.length ? ' *' : ''}</strong><p className="small muted">Upload it once: one file covers every credential you reuse from that evaluation, across all criteria.</p></div>
          {reused.length === 0 ? <p className="small muted">Not needed yet. This appears once any credential is set to Reuse approved.</p> : (
            <>
              {canEdit ? <FileSlot file={journey.borForm?.file} missing={tried && missingBor} onPick={(file) => actions.setBorForm(applicant.id, { file, number: PAST_EVALUATION.number, date: PAST_EVALUATION.date })} /> : <p className="small">📄 {journey.borForm?.file?.name || 'Not uploaded'}</p>}
              {tried && missingBor && <p className="small error-text">Form missing. Upload the BOR-approved form for BOR Resolution {PAST_EVALUATION.number} to reuse {reused.map((x) => x.title).join(', ')}.</p>}
              <p className="small muted">{journey.borForm ? 'Covers' : 'Reuse approved is on for'}: {reused.map(label).join(', ')}</p>
            </>
          )}
        </div>
      </section>

      {!lockedOut && canEdit && (
        <div className="row cfp-actions">
          {!isOpen && <Button variant="secondary" onClick={() => { actions.saveDraft(applicant.id); setDraftMsg(stamp()); }}>Save draft</Button>}
          <Button onClick={submit}>{isOpen ? 'Resubmit credentials' : 'Submit credentials'}</Button>
          <span className="small muted">{isOpen ? 'Only the items marked Needs correction can be changed. Your resubmission is logged.' : 'A saved draft is not a submission. * Required'}</span>
        </div>
      )}
      {confirm && (
        <Confirm title={isOpen ? 'Resubmit your credentials?' : 'Submit your credentials?'} confirmLabel={isOpen ? 'Resubmit' : 'Submit'} onCancel={() => setConfirm(false)} onConfirm={() => { actions.submitCredentials(applicant.id); setConfirm(false); setDraftMsg(''); setTried(false); setDone(isOpen ? 'resubmitted' : 'submitted'); }}>
          {isOpen ? 'Your evaluator will review the updated credentials.' : 'Your points are computed automatically after you submit.'}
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
  const types = pickableTypes(state.setup.types?.[criterion] ?? CREDENTIAL_TYPES[criterion] ?? [], state.cycle.ay);
  const fbs = feedback.filter((x) => !x.resolved && x.itemId.startsWith('cred'));
  const isOpen = fbs.length > 0;
  const canEdit = isOpen ? !revClosed : !journey.credsSubmitted && !closed;
  const status = isOpen ? 'For Revision' : journey.credsSubmitted ? 'Submitted' : 'Draft';
  const deadline = fmtDeadline(isOpen ? state.cycle.revisionDeadline : state.cycle.deadline, isOpen ? state.cycle.revisionTime : state.cycle.deadlineTime);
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