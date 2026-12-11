import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BackLink, Badge, Banner, Button, Card, Confirm, Empty, FilePicker, KV, Notice, PageHeader, Select, Input, validateFile } from '../../components/ui.jsx';
import { fmtDate } from '../../lib/format.js';
import { CREDENTIAL_TYPES, CRITERIA, computePoints, computedRank, fmt, sumRaw } from '../../lib/points.js';
import { useMine, LockedNotice } from './shared.jsx';

export function Credentials() {
  const { state, actions, applicant, journey, open, p, credsOpen, closed, revClosed } = useMine();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const [toast, setToast] = useState('');
  if (!credsOpen) return <><PageHeader title="Rank Credentials" /><LockedNotice text={p < 2 ? 'Submit your CFP requirements first.' : 'Your evaluator must record a Passed CFP outcome first. This stage opens after that.'} /></>;
  const fb = open('cred');
  const canEdit = fb ? !revClosed : !journey.credsSubmitted && !closed;
  const hasReused = journey.credentials.some((c) => c.reused);
  const missingBor = hasReused && !journey.borForm;
  const raw = sumRaw(journey.credentials);
  const pts = computePoints(raw, applicant.appliedRank, state.setup);

  return (
    <>
      <PageHeader title="Rank Credentials" sub={`Applying for ${applicant.appliedRank}. Points are computed automatically.`} />
      {journey.credsSubmitted && !open('cred') && <Banner tone="success" title="Credentials submitted">Your evaluator is reviewing them. You cannot add or remove credentials now.</Banner>}
      {open('cred') && <Banner tone="warn" title="Your evaluator asked for a correction">Fix the flagged credential, then submit again.</Banner>}
      {!journey.credsSubmitted && closed && <Banner tone="warn" title="Submission closed">The submission deadline ({fmtDate(state.cycle.deadline)}) has passed. Contact HRMD.</Banner>}
      {fb && revClosed && <Banner tone="warn" title="Revision closed">The revision deadline ({fmtDate(state.cycle.revisionDeadline)}) has passed. Contact HRMD.</Banner>}
      {toast && <Banner tone="success">{toast}</Banner>}
      <div className="grid grid-2">
        {CRITERIA.map((c) => {
          const items = journey.credentials.filter((x) => x.criterion === c.key);
          return (
            <Card key={c.key}>
              <div className="row-between">
                <h3>{c.label}</h3>
                <Badge tone="blue">Weight {state.setup.weights[applicant.appliedRank]?.[c.key] ?? 0}</Badge>
              </div>
              <p className="muted small">{c.hint}</p>
              {items.length === 0 ? <p className="small muted">No credentials added.</p> : (
                <div className="list">
                  {items.map((it) => (
                    <div className="row-between" key={it.id}>
                      <span><strong>{it.title}</strong><br /><span className="small muted">{it.reused ? 'Reused · ' : ''}{it.points} raw points</span></span>
                      {canEdit && <Button size="sm" variant="ghost" aria-label={`Remove ${it.title}`} onClick={() => actions.removeCredential(applicant.id, it.id)}>Remove</Button>}
                    </div>
                  ))}
                </div>
              )}
              {canEdit && <Button variant="secondary" to={`/applicant/credentials/add/${c.key}`}>Add credential</Button>}
            </Card>
          );
        })}
      </div>
      {hasReused && (
        <Card title="BOR-approved form">
          {journey.borForm ? (
            <KV items={[['File', journey.borForm.file?.name], ['BOR resolution no.', journey.borForm.number], ['Date approved', fmtDate(journey.borForm.date)]]} />
          ) : <Banner tone="error">Attach the BOR-approved form to submit reused credentials.</Banner>}
          {canEdit && <Button variant="secondary" to="/applicant/credentials/reuse">{journey.borForm ? 'Replace BOR form' : 'Attach BOR form'}</Button>}
        </Card>
      )}
      <Card title="Points">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Criterion</th><th className="num">Raw</th><th className="num">Weight</th><th className="num">Points</th></tr></thead>
            <tbody>
              {pts.rows.map((r) => (
                <tr key={r.key}><td>{r.label}</td><td className="num">{fmt(r.raw)}</td><td className="num">{r.weight}</td><td className="num">{fmt(r.weighted)}</td></tr>
              ))}
              <tr><td colSpan="3">Sub-total</td><td className="num">{fmt(pts.subtotal)}</td></tr>
              <tr><td colSpan="3">Base points ({applicant.appliedRank})</td><td className="num">{fmt(pts.base)}</td></tr>
              <tr className="total"><td colSpan="3">Total points</td><td className="num">{fmt(pts.total)}</td></tr>
            </tbody>
          </table>
        </div>
        <p className="small muted">Computed rank: {computedRank(pts.total, state.setup)}. Point values follow the ISRP 2005 tables.</p>
      </Card>
      {canEdit && (
        <div className="row">
          <Button disabled={journey.credentials.length === 0 || missingBor} onClick={() => setConfirm(true)}>Submit credentials</Button>
          <Button variant="secondary" to="/applicant/credentials/reuse">Reuse previous credentials</Button>
          <Button variant="secondary" onClick={() => { actions.saveDraft(applicant.id); setToast('Draft saved. You can continue later.'); }}>Save draft</Button>
        </div>
      )}
      {canEdit && journey.credentials.length === 0 && <p className="small muted">Add at least one credential to submit.</p>}
      {canEdit && missingBor && <p className="small muted">Attach the BOR-approved form to submit reused credentials.</p>}
      {confirm && (
        <Confirm title="Submit your credentials?" confirmLabel="Submit" onCancel={() => setConfirm(false)} onConfirm={() => { actions.submitCredentials(applicant.id); setConfirm(false); setDone(true); }}>
          Your points are computed automatically after you submit.
        </Confirm>
      )}
      {done && <Notice title="Credentials submitted" onClose={() => setDone(false)}>HRMD will assign your evaluator. You can follow progress in Application Status.</Notice>}
    </>
  );
}

export function AddCredential() {
  const { criterion } = useParams();
  const { state, actions, applicant, credsOpen, journey, open, closed, revClosed } = useMine();
  const nav = useNavigate();
  const meta = CRITERIA.find((c) => c.key === criterion);
  const types = (state.setup.types?.[criterion] ?? CREDENTIAL_TYPES[criterion] ?? []).filter((t) => !t.retired);
  const [f, setF] = useState({ type: '0', title: '', date: '', file: null });
  const [errs, setErrs] = useState({});
  const [done, setDone] = useState(false);
  if (!meta) return <Empty title="Criterion not found" action={<Button to="/applicant/credentials">Back to Rank Credentials</Button>} />;
  if (!credsOpen) return <LockedNotice text="Your evaluator must record a Passed CFP outcome first." />;
  const editable = open('cred') ? !revClosed : !journey.credsSubmitted && !closed;
  if (!editable) return <LockedNotice text="Credentials can no longer be added. Check the deadline or contact HRMD." to="/applicant/credentials" />;
  if (types.length === 0) return <Empty title="No requirements available" action={<Button to="/applicant/credentials">Back to Rank Credentials</Button>}>All requirements in this category are retired.</Empty>;

  function submit(e) {
    e.preventDefault();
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
    setDone(true);
  }
  return (
    <>
      <BackLink to="/applicant/credentials">Rank Credentials</BackLink>
      <PageHeader title={`Add credential`} sub={`${meta.label}. ${meta.hint}`} />
      <Card>
        <form className="form" onSubmit={submit} noValidate>
          <Select label="Credential type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} options={types.map((t, i) => ({ value: String(i), label: `${t.label} (${t.points} raw points)` }))} />
          <Input label="Title" value={f.title} error={errs.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <Input label="Date on the document" type="date" value={f.date} error={errs.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          <FilePicker label="Document" value={f.file} error={errs.file} onChange={(v) => { setF({ ...f, file: v }); setErrs({ ...errs, file: '' }); }} />
          <Button type="submit">Save credential</Button>
        </form>
      </Card>
      {done && <Notice title="Credential added" onClose={() => nav('/applicant/credentials')}>The credential is added to {meta.label}. Your points update automatically.</Notice>}
    </>
  );
}
