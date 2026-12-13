import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BackLink, Badge, Banner, Button, Card, Confirm, Empty, FilePicker, KV, Notice, PageHeader, Select, Input, validateFile } from '../../components/ui.jsx';
import { fmtDate, stamp } from '../../lib/format.js';
import { CREDENTIAL_TYPES, CRITERIA, computePoints, fmt, sumRaw } from '../../lib/points.js';
import { useMine, LockedNotice, StageBar, STATUS_TONE } from './shared.jsx';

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
                      {canEdit && <td><Button size="sm" variant="ghost" aria-label={`Remove ${it.title}`} onClick={() => actions.removeCredential(applicant.id, it.id)}>Remove</Button></td>}
                    </tr>
                  );
                }),
                canEdit && <tr key={`${k.key}-add`}><td></td><td colSpan="6"><div className="row"><Button size="sm" variant="secondary" to={`/applicant/credentials/add/${k.key}`}>Add credential</Button>{items.length === 0 && <span className="small muted">No credentials added.</span>}</div></td></tr>,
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
        <Confirm title={isOpen ? 'Resubmit your credentials?' : 'Submit your credentials?'} confirmLabel="Submit" onCancel={() => setConfirm(false)} onConfirm={() => { actions.submitCredentials(applicant.id); setConfirm(false); setDone(true); }}>
          Your points are computed automatically after you submit.
        </Confirm>
      )}
      {done && <Notice title="Credentials submitted" onClose={() => setDone(false)}>Your evaluator reviews them next. You can follow progress in Application Status.</Notice>}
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