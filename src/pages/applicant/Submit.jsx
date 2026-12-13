import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BackLink, Badge, Banner, Button, Card, Check, Confirm, FilePicker, KV, Notice, PageHeader, validateFile } from '../../components/ui.jsx';
import { fmtDate, stamp } from '../../lib/format.js';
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
        <Banner title={`Submission is open until ${deadline}`}>Submit the COA first. CFP requirements open once your COA is submitted.</Banner>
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
            journey.coa ? ['Submitted', 'Yes'] : ['Last saved', journey.coaDraft ? 'Draft saved' : 'Not saved yet'],
          ]} />
          <div className="stack">
            <Button onClick={submit} disabled={!canEdit}>{isOpen ? 'Resubmit COA' : 'Submit COA'}</Button>
            <Button variant="secondary" onClick={saveDraft} disabled={!canEdit}>Save draft</Button>
          </div>
          <p className="small muted">{!canEdit && !journey.coa ? 'Submitting and saving are turned off after the deadline.' : isOpen ? 'Only the document marked Needs correction can be replaced. Your resubmission is logged.' : 'A saved draft is not a submission. Only a submitted COA unlocks the CFP requirements.'}</p>
        </Card>
      </div>
      {confirm && (
        <Confirm title={isOpen ? 'Resubmit your COA?' : 'Submit your COA?'} confirmLabel="Submit" onCancel={() => setConfirm(false)} onConfirm={() => { actions.submitCoa(applicant.id, file); setConfirm(false); setDone(true); }}>
          Your evaluator will review it after you submit.
        </Confirm>
      )}
      {done && <Notice title="COA submitted" label="Continue" onClose={() => nav('/applicant/journey')}>Your COA was submitted. The CFP requirements stage opens next.</Notice>}
    </>
  );
}

export function Cfp() {
  const { state, actions, applicant, journey, open, p, closed, revClosed } = useMine();
  const nav = useNavigate();
  const [f, setF] = useState(journey.cfpDraft || { ftl: null, service: null, other: null });
  const [errs, setErrs] = useState({});
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const [draftMsg, setDraftMsg] = useState(false);
  if (p < 1) return <><BackLink to="/applicant/journey">My Promotion Journey</BackLink><LockedNotice text="Submit your COA first. This stage opens after your COA is submitted." /></>;
  const fb = open('cfp');
  const canEdit = fb ? !revClosed : !journey.cfp && !closed;

  function saveDraft() {
    if (!f.ftl && !f.service && !f.other) return setErrs({ ftl: 'Choose at least one file to save a draft.' });
    actions.saveCfpDraft(applicant.id, f);
    setDraftMsg(true);
  }

  function submit() {
    const er = {};
    if (validateFile(f.ftl)) er.ftl = validateFile(f.ftl);
    if (validateFile(f.service)) er.service = validateFile(f.service);
    setErrs(er);
    if (!Object.keys(er).length) setConfirm(true);
  }
  const pick = (k) => (v) => { setF({ ...f, [k]: v }); setErrs({ ...errs, [k]: '' }); setDraftMsg(false); };
  return (
    <>
      <BackLink to="/applicant/journey">My Promotion Journey</BackLink>
      <PageHeader title="CFP requirements" sub="Step 2 of 6" />
      {open('cfp') && <Banner tone="warn" title="Your evaluator asked for a correction">Resubmit the file that was flagged. Details are in Corrections.</Banner>}
      {draftMsg && <Banner tone="success">Draft saved. You can continue later.</Banner>}
      <Card>
        {journey.cfp && (
          <div className="stack">
            <div className="row-between"><strong>Submitted files</strong><Badge tone="green">Submitted</Badge></div>
            <KV items={[['Faculty teaching load (FTL)', journey.cfp.ftl?.name], ['Service record', journey.cfp.service?.name], ['Other CFP requirements', journey.cfp.other?.name || 'None']]} />
          </div>
        )}
        {canEdit ? (
          <>
            <FilePicker label="Faculty teaching load (FTL)" value={f.ftl} error={errs.ftl} onChange={pick('ftl')} />
            <FilePicker label="Service record" value={f.service} error={errs.service} onChange={pick('service')} />
            <FilePicker label="Other CFP requirements listed by HR (optional)" value={f.other} onChange={pick('other')} />
            <div className="row">
              <Button onClick={submit}>{journey.cfp ? 'Resubmit CFP requirements' : 'Submit CFP requirements'}</Button>
              {!journey.cfp && <Button variant="secondary" onClick={saveDraft}>Save draft</Button>}
            </div>
          </>
        ) : fb && revClosed ? <p className="muted">The revision deadline ({fmtDate(state.cycle.revisionDeadline)}) has passed. Contact HRMD.</p>
          : !journey.cfp && closed ? <p className="muted">The submission deadline ({fmtDate(state.cycle.deadline)}) has passed, so new submissions are closed. Contact HRMD.</p>
          : <p className="muted">Your CFP requirements are submitted. You can change them only if your evaluator asks for a correction.</p>}
      </Card>
      {confirm && (
        <Confirm title="Submit your CFP requirements?" confirmLabel="Submit" onCancel={() => setConfirm(false)} onConfirm={() => { actions.submitCfp(applicant.id, f); setConfirm(false); setDone(true); }}>
          Your evaluator will review them after you submit.
        </Confirm>
      )}
      {done && <Notice title="CFP requirements submitted" label="Continue" onClose={() => nav('/applicant/journey')}>Your CFP requirements were submitted. HRMD assigns an evaluator to evaluate them, and rank credentials open once they are given a Passed CFP outcome.</Notice>}
    </>
  );
}