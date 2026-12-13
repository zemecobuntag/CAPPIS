import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BackLink, Badge, Banner, Button, Card, Check, Confirm, Input, KV, Notice, PageHeader, validateFile } from '../../components/ui.jsx';
import { CFP_GROUPS, CFP_ITEMS, cfpMissing } from '../../lib/cfp.js';
import { daysLeft, fmtDate, stamp } from '../../lib/format.js';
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
  const deadline = `${fmtDate(isOpen ? c.revisionDeadline : c.deadline)}, 5:00 PM`;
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
      <BackLink to="/applicant/journey">My Promotion Journey</BackLink>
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

// A10–A12 · CFP requirements: fields and files for each requirement in lib/cfp.js
export function Cfp() {
  const { state, actions, applicant, journey, feedback, p, closed, revClosed } = useMine();
  const nav = useNavigate();
  const [f, setF] = useState(journey.cfpDraft || journey.cfp || {});
  const [missing, setMissing] = useState(null);
  const [fileErr, setFileErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const [draftMsg, setDraftMsg] = useState(false);
  if (p < 1) return <><BackLink to="/applicant/journey">My Promotion Journey</BackLink><LockedNotice text="Submit your COA first. This stage opens after your COA is submitted." /></>;
  const c = state.cycle;
  const fbs = feedback.filter((x) => !x.resolved && x.itemId.startsWith('cfp-'));
  const isOpen = fbs.length > 0;
  const noteOf = (key) => fbs.find((x) => x.itemId === `cfp-${key}`);
  const reviews = state.reviews[applicant.id] || {};
  const lockedOut = isOpen ? revClosed : !journey.cfp && closed;
  const canEdit = (key) => (isOpen ? !!noteOf(key) && !revClosed : !journey.cfp && !closed);
  const status = lockedOut ? 'Not submitted' : isOpen ? 'For Revision' : journey.cfp ? 'Submitted' : 'Draft';
  const deadline = `${fmtDate(isOpen ? c.revisionDeadline : c.deadline)}, 5:00 PM`;
  const complete = CFP_ITEMS.filter((it) => !cfpMissing(it, f[it.key]).length).length;
  const missingKeys = new Set((missing || []).map(([it]) => it.key));

  const setField = (key, label) => (e) => { setF({ ...f, [key]: { ...f[key], [label]: e.target.value } }); setDraftMsg(false); };
  const pick = (key, i) => (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const m = validateFile(file);
    setFileErr(m);
    if (m) return;
    const files = [...(f[key]?.files || [])];
    files[i] = { name: file.name, size: file.size };
    setF({ ...f, [key]: { ...f[key], files } });
    setDraftMsg(false);
  };
  function badge(it) {
    if (isOpen) {
      if (noteOf(it.key)) return ['Needs correction', 'yellow'];
      return reviews[`cfp-${it.key}`]?.status === 'verified' ? ['Satisfied', 'green'] : ['Under review', 'blue'];
    }
    const miss = cfpMissing(it, f[it.key]);
    if (!miss.length) return ['Complete', 'green'];
    if (missingKeys.has(it.key)) return ['Missing', 'red'];
    return miss.length < it.fields.length + (it.files || 0) ? ['Incomplete', 'yellow'] : ['To do', 'gray'];
  }
  function saveDraft() {
    actions.saveCfpDraft(applicant.id, f);
    setMissing(null);
    setDraftMsg(stamp());
  }
  function submit() {
    const list = CFP_ITEMS.map((it) => [it, cfpMissing(it, f[it.key])]).filter(([, m]) => m.length);
    if (list.length) { actions.saveCfpDraft(applicant.id, f); return setMissing(list); }
    setMissing(null);
    setConfirm(true);
  }

  return (
    <>
      <BackLink to="/applicant/journey">My Promotion Journey</BackLink>
      <PageHeader title="CFP requirements" sub={`Stage 2 of 3 · Qualification requirements for ${applicant.appliedRank}`} actions={<Badge tone={STATUS_TONE[status]}>{status}</Badge>} />
      <StageBar items={[
        ['COA', isOpen ? 'Accepted' : 'Submitted'],
        ['CFP requirements', lockedOut ? 'Closed' : isOpen ? 'For revision' : journey.cfp ? 'Submitted' : 'In progress'],
        ['Credentials', p >= 3 ? 'Submitted' : 'Locked'],
      ]} current={1} />
      {lockedOut ? (
        <Banner tone="error" title={isOpen ? 'Revision closed' : 'Submission closed'}>The deadline was {deadline}. {isOpen ? 'Your correction was not submitted.' : 'Your CFP requirements were not submitted, and late submissions are not accepted.'} Contact HRMD if you believe this is an error.</Banner>
      ) : missing ? (
        <Banner tone="error" title={`Your CFP requirements were not submitted. ${missing.length} required item${missing.length > 1 ? 's are' : ' is'} missing:`}>
          {missing.map(([it, m]) => <span key={it.key} className="block">• {it.title}: {m.join(', ')}</span>)}
        </Banner>
      ) : draftMsg ? (
        <Banner tone="success" title={`Draft saved at ${draftMsg}`}>Your draft is not submitted yet. Submit your CFP requirements before {deadline}.</Banner>
      ) : isOpen ? (
        <Banner tone="warn" title={`Revision requested by ${fbs[0].from} on ${fbs[0].at}`}>Fix the item{fbs.length > 1 ? 's' : ''} marked below and resubmit by {deadline}.</Banner>
      ) : journey.cfp ? (
        <Banner tone="success" title="CFP requirements submitted">Your evaluator reviews them next. Credentials open once you get a Passed CFP outcome.</Banner>
      ) : (
        <Banner title={`Your COA is submitted. CFP requirements are open until ${deadline} · ${daysLeft(c.deadline)} days left`}>Credentials open once your CFP requirements are submitted and passed.</Banner>
      )}
      <div className="journey">
        <section className="stack">
          {CFP_GROUPS.map((g) => (
            <Card key={g.title} title={g.title}>
              <p className="small muted">{g.sub}</p>
              {g.items.map((it) => {
                const e = f[it.key] || {};
                const [label, tone] = badge(it);
                const edit = canEdit(it.key);
                const fb = noteOf(it.key);
                return (
                  <div key={it.key} className={`rev-item${fb ? ' doc-fix' : missingKeys.has(it.key) ? ' doc-missing' : ''}`}>
                    <div className="row-between">
                      <div><strong>{it.title}</strong><p className="small muted">{it.sub}</p></div>
                      <Badge tone={tone}>{label}</Badge>
                    </div>
                    <div className="field-grid">
                      {it.fields.map(([fl, ph]) => <Input key={fl} label={fl} placeholder={ph ? `e.g. ${ph}` : undefined} value={e[fl] || ''} onChange={setField(it.key, fl)} disabled={!edit} />)}
                    </div>
                    {it.uses ? (
                      <div className="doc-row"><p className="small link">{it.uses}</p></div>
                    ) : Array.from({ length: it.files }, (_, i) => (
                      <div className="doc-row" key={i}>
                        <div className="item-main">
                          {e.files?.[i] ? <p className="small link">Attached: {e.files[i].name}</p> : <p className={`small ${missingKeys.has(it.key) ? 'error-text' : 'muted'}`}>No file yet{it.files > 1 ? ` · ${it.fileLabel} ${i + 1}` : it.fileLabel ? ` · ${it.fileLabel}` : ''}</p>}
                        </div>
                        {edit && (
                          <label className="btn btn-secondary btn-sm">
                            {e.files?.[i] ? (fb ? 'Replace file' : 'Replace') : 'Upload file'}
                            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={pick(it.key, i)} hidden />
                          </label>
                        )}
                      </div>
                    ))}
                    {fb && <p className="small">Evaluator: &quot;{fb.note}&quot;</p>}
                  </div>
                );
              })}
            </Card>
          ))}
          {fileErr && <Banner tone="error">{fileErr}</Banner>}
        </section>
        <Card title={isOpen ? 'Resubmission' : 'Submission'}>
          <KV items={[
            [isOpen ? 'Revision deadline' : 'Deadline', deadline],
            isOpen ? ['To fix', `${fbs.length} item${fbs.length > 1 ? 's' : ''}`] : ['Items', `${complete} of ${CFP_ITEMS.length} complete`],
            ['Status', <Badge key="s" tone={STATUS_TONE[status]}>{status}</Badge>],
            journey.cfp ? ['Submitted', 'Yes'] : ['Last saved', draftMsg || journey.cfpSavedAt || 'Not saved yet'],
          ]} />
          <div className="stack">
            <Button onClick={submit} disabled={lockedOut || (!isOpen && !!journey.cfp)}>{isOpen ? 'Resubmit CFP requirements' : 'Submit CFP requirements'}</Button>
            {!journey.cfp && <Button variant="secondary" onClick={saveDraft} disabled={lockedOut}>Save draft</Button>}
          </div>
          <p className="small muted">{lockedOut ? 'Submitting and saving are turned off after the deadline.' : isOpen ? 'Only items marked Needs correction can be changed. Your resubmission is logged.' : missing ? 'Your entries are kept as a draft. Add what is missing, then submit again.' : 'A saved draft is not a submission.'}</p>
        </Card>
      </div>
      {confirm && (
        <Confirm title={isOpen ? 'Resubmit your CFP requirements?' : 'Submit your CFP requirements?'} confirmLabel="Submit" onCancel={() => setConfirm(false)} onConfirm={() => { actions.submitCfp(applicant.id, f); setConfirm(false); setDone(isOpen ? 'resubmitted' : 'submitted'); }}>
          Your evaluator will review them after you submit.
        </Confirm>
      )}
      {done && <Notice title={`CFP requirements ${done}`} label="Continue" onClose={() => nav('/applicant/journey')}>{done === 'resubmitted' ? 'Your evaluator will review the updated requirements.' : 'Your CFP requirements were submitted. HRMD assigns an evaluator to evaluate them, and rank credentials open once they are given a Passed CFP outcome.'}</Notice>}
    </>
  );
}