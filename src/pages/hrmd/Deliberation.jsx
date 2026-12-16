import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../../store.jsx';
import { Badge, Banner, Button, Card, Confirm, Empty, Input, PageHeader, Select, Tabs, Textarea } from '../../components/ui.jsx';
import { fmtDate } from '../../lib/format.js';
import { activeApplicants, BOR, DELIB, OUTCOME_TONE } from '../../data/mock.js';
import { Summary } from './Summary.jsx';

export function Deliberation() {
  const { state, actions } = useStore();
  const eligible = activeApplicants(state).filter((a) => a.progress === 4 && state.evaluations[a.id]?.confirmed);
  const [f, setF] = useState({ id: '', outcome: DELIB.REC, remarks: '', corrections: '', revisionDeadline: state.cycle.revisionDeadline });
  const [errs, setErrs] = useState({});
  const [msg, setMsg] = useState('');
  const [confirm, setConfirm] = useState(false);
  const recorded = activeApplicants(state).filter((a) => state.deliberation[a.id]);
  function ask(e) {
    e.preventDefault();
    const er = {};
    if (!f.id) er.id = 'Choose an applicant.';
    if (f.outcome !== DELIB.REC && !f.remarks.trim()) er.remarks = 'Add remarks for this outcome.';
    if (f.outcome === DELIB.CORR && !f.corrections.trim()) er.corrections = 'List the corrections the applicant must make.';
    if (f.corrections.trim() && !f.revisionDeadline) er.revisionDeadline = 'Choose the revision deadline for these corrections.';
    setErrs(er);
    if (!Object.keys(er).length) setConfirm(true);
  }
  const target = state.applicants.find((a) => a.id === f.id);
  return (
    <>
      <PageHeader title="Deliberation Outcome" sub={`Deliberation date: ${fmtDate(state.cycle.deliberation)}`} />
      {msg && <Banner tone="success">{msg}</Banner>}
      {eligible.length === 0 ? <Empty title="No applicants ready">Applicants appear here after their evaluator confirms the evaluation.</Empty> : (
        <Card title="Record outcome">
          <form className="form" onSubmit={ask} noValidate>
            <Select label="Applicant" value={f.id} error={errs.id} onChange={(e) => setF({ ...f, id: e.target.value })} options={[{ value: '', label: 'Choose an applicant' }, ...eligible.map((a) => ({ value: a.id, label: `${a.name} · evaluator: ${state.evaluations[a.id].outcome}` }))]} />
            <Select label="Outcome" value={f.outcome} onChange={(e) => setF({ ...f, outcome: e.target.value })} options={[DELIB.REC, DELIB.CORR, DELIB.NOT]} />
            <Textarea label="Remarks" value={f.remarks} error={errs.remarks} onChange={(e) => setF({ ...f, remarks: e.target.value })} />
            <Textarea label={f.outcome === DELIB.CORR ? 'Required corrections' : 'Required corrections (leave blank if none)'} value={f.corrections} error={errs.corrections} onChange={(e) => setF({ ...f, corrections: e.target.value })} hint="The applicant sees these with the revision deadline." />
            {f.corrections.trim() && <Input label="Revision deadline" type="date" value={f.revisionDeadline} error={errs.revisionDeadline} onChange={(e) => setF({ ...f, revisionDeadline: e.target.value })} />}
            <Button type="submit">Record outcome</Button>
          </form>
        </Card>
      )}
      {recorded.length > 0 && (
        <Card title="Recorded outcomes"><div className="list">{recorded.map((a) => <div className="row-between" key={a.id}><span><strong>{a.name}</strong><br /><span className="small muted">{state.deliberation[a.id].at}</span></span><span className="stack"><Badge tone={OUTCOME_TONE[state.deliberation[a.id].outcome] || 'gray'}>{state.deliberation[a.id].outcome}</Badge>{state.deliberation[a.id].corrections && <Badge tone="blue">Corrections due {fmtDate(state.deliberation[a.id].revisionDeadline)}</Badge>}</span></div>)}</div></Card>
      )}
      {confirm && target && (
        <Confirm title="Record deliberation outcome?" confirmLabel="Record" onCancel={() => setConfirm(false)} onConfirm={() => { actions.recordDeliberation(f.id, { outcome: f.outcome, remarks: f.remarks.trim(), corrections: f.corrections.trim(), revisionDeadline: f.corrections.trim() ? f.revisionDeadline : null }); setMsg(`Outcome recorded for ${target.name}: ${f.outcome}.`); setF({ id: '', outcome: DELIB.REC, remarks: '', corrections: '', revisionDeadline: state.cycle.revisionDeadline }); setConfirm(false); }}>
          {target.name}: {f.outcome}. The applicant is notified{f.corrections.trim() ? ' with the required corrections and revision deadline' : ''}.
        </Confirm>
      )}
    </>
  );
}

export function Bor() {
  const { state, actions } = useStore();
  const eligible = activeApplicants(state).filter((a) => a.progress === 5 && state.deliberation[a.id]?.outcome === DELIB.REC);
  const [f, setF] = useState({ id: '', decision: BOR.YES, number: '', date: '', note: '' });
  const [errs, setErrs] = useState({});
  const [msg, setMsg] = useState('');
  const recorded = activeApplicants(state).filter((a) => state.bor[a.id]);
  function submit(e) {
    e.preventDefault();
    const er = {};
    if (!f.id) er.id = 'Choose an applicant.';
    if (!f.number.trim()) er.number = 'Enter the resolution number.';
    if (!f.date) er.date = 'Choose the resolution date.';
    else if (state.deliberation[f.id] && new Date(`${f.date}T23:59:59`) < new Date(state.deliberation[f.id].at)) er.date = 'The resolution date cannot be before the deliberation.';
    if (f.number.trim() && !/\d/.test(f.number)) er.number = 'Enter the resolution number, e.g. BOR Resolution No. 045, S. 2027.';
    setErrs(er);
    if (Object.keys(er).length) return;
    actions.recordBor(f.id, { decision: f.decision, number: f.number.trim(), date: f.date, note: f.note.trim() });
    setMsg(`BOR decision recorded: ${f.decision} (${f.number.trim()}).`);
    setF({ id: '', decision: BOR.YES, number: '', date: '', note: '' });
  }
  return (
    <>
      <PageHeader title="BOR Resolution" sub="Record the BOR decision for applicants recommended for promotion." />
      {msg && <Banner tone="success">{msg}</Banner>}
      {eligible.length === 0 ? <Empty title="No applicants waiting">Applicants appear here after a Recommended for Promotion deliberation outcome.</Empty> : (
        <Card>
          <form className="form" onSubmit={submit} noValidate>
            <Select label="Applicant" value={f.id} error={errs.id} onChange={(e) => setF({ ...f, id: e.target.value })} options={[{ value: '', label: 'Choose an applicant' }, ...eligible.map((a) => ({ value: a.id, label: a.name }))]} />
            <Select label="BOR decision" value={f.decision} onChange={(e) => setF({ ...f, decision: e.target.value })} options={[BOR.YES, BOR.NO]} />
            <Input label="Resolution number" hint="Copy it from the BOR resolution, e.g. BOR Resolution No. 045, S. 2027." value={f.number} error={errs.number} onChange={(e) => setF({ ...f, number: e.target.value })} />
            <Input label="Resolution date" type="date" value={f.date} error={errs.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
            <Textarea label="Note (optional)" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
            <Button type="submit">Record BOR decision</Button>
          </form>
        </Card>
      )}
      {recorded.length > 0 && <Card title="Recorded BOR decisions"><div className="list">{recorded.map((a) => <div className="row-between" key={a.id}><strong>{a.name}</strong><span className="row"><Badge tone={OUTCOME_TONE[state.bor[a.id].decision] || 'green'}>{state.bor[a.id].decision || BOR.YES}</Badge><span>{state.bor[a.id].number} · {fmtDate(state.bor[a.id].date)}</span></span></div>)}</div></Card>}
    </>
  );
}

// Figma H5: one Outcomes page with Deliberation, Summary and BOR Decision tabs.
export function Outcomes() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'deliberation';
  return (
    <>
      <Tabs value={tab} onChange={(v) => setParams(v === 'deliberation' ? {} : { tab: v })} tabs={[{ value: 'deliberation', label: 'Deliberation' }, { value: 'summary', label: 'Summary' }, { value: 'bor', label: 'BOR Decision' }]} />
      {tab === 'summary' ? <Summary /> : tab === 'bor' ? <Bor /> : <Deliberation />}
    </>
  );
}