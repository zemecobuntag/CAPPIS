import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BackLink, Badge, Banner, Button, Card, Confirm, FilePicker, KV, Notice, PageHeader, validateFile } from '../../components/ui.jsx';
import { fmtDate } from '../../lib/format.js';
import { useMine, LockedNotice } from './shared.jsx';

export function Coa() {
  const { state, actions, applicant, journey, open, closed, revClosed } = useMine();
  const [file, setFile] = useState(journey.coaDraft || null);
  const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const [draftMsg, setDraftMsg] = useState(false);
  const nav = useNavigate();
  const fb = open('coa');
  const canEdit = fb ? !revClosed : !journey.coa && !closed;

  function saveDraft() {
    if (!file) return setErr('Choose a file to save a draft.');
    actions.saveCoaDraft(applicant.id, file);
    setDraftMsg(true);
  }

  function submit() {
    const m = validateFile(file);
    setErr(m);
    if (!m) setConfirm(true);
  }
  return (
    <>
      <BackLink to="/applicant/journey">My Promotion Journey</BackLink>
      <PageHeader title="Submit your COA" sub="Step 1 of 6" />
      {fb && <Banner tone="warn" title="Your evaluator asked for a correction">Upload a corrected file and submit again. Details are in Feedback & Corrections.</Banner>}
      {draftMsg && <Banner tone="success">Draft saved. You can continue later.</Banner>}
      <Card>
        {journey.coa && (
          <div className="row-between"><span>Submitted file: <strong>{journey.coa.name}</strong></span><Badge tone="green">Submitted</Badge></div>
        )}
        {canEdit ? (
          <>
            <FilePicker label="COA document" value={file} error={err} onChange={(f) => { setFile(f); setErr(''); setDraftMsg(false); }} />
            <div className="row">
              <Button onClick={submit}>{journey.coa ? 'Resubmit COA' : 'Submit COA'}</Button>
              {!journey.coa && <Button variant="secondary" onClick={saveDraft}>Save draft</Button>}
            </div>
          </>
        ) : fb && revClosed ? <p className="muted">The revision deadline ({fmtDate(state.cycle.revisionDeadline)}) has passed. Contact HRMD.</p>
          : !journey.coa && closed ? <p className="muted">The submission deadline ({fmtDate(state.cycle.deadline)}) has passed, so new submissions are closed. Contact HRMD.</p>
          : <p className="muted">Your COA is submitted. You can change it only if your evaluator asks for a correction.</p>}
      </Card>
      {confirm && (
        <Confirm title="Submit your COA?" confirmLabel="Submit" onCancel={() => setConfirm(false)} onConfirm={() => { actions.submitCoa(applicant.id, file); setConfirm(false); setDone(true); }}>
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
      {open('cfp') && <Banner tone="warn" title="Your evaluator asked for a correction">Resubmit the file that was flagged. Details are in Feedback & Corrections.</Banner>}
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
