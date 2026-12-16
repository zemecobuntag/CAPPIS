import { useState } from 'react';
import { useStore } from '../../store.jsx';
import { Link } from 'react-router-dom';
import { Badge, Banner, Button, Card, Check, Input, KV, Modal, Notice, PageHeader } from '../../components/ui.jsx';
import { fmtDate, fmtDeadline, isPast } from '../../lib/format.js';
import { activeApplicants, DELIB } from '../../data/mock.js';
import { nextQuarter, periodLabel, quarterOf } from '../../data/archive.js';

export function Cycle() {
  const { state, actions } = useStore();
  // Older saved cycles have no times yet; deadlines then close at 5:00 PM.
  const base = { deadlineTime: '17:00', revisionTime: '17:00', resubmissionTime: '17:00', ...state.cycle };
  const [f, setF] = useState(base);
  const [errs, setErrs] = useState({});
  const [saved, setSaved] = useState(false);
  const [closing, setClosing] = useState(false);
  const [closed, setClosed] = useState(null);
  const [sure, setSure] = useState(false);
  const period = quarterOf(state.cycle.deadline);
  const next = nextQuarter(period);
  const active = activeApplicants(state);
  const ready = active.filter((a) => state.deliberation[a.id] && (state.deliberation[a.id].outcome !== DELIB.REC || state.bor[a.id]));
  const deferred = ready.filter((a) => state.deliberation[a.id].outcome === DELIB.CORR).length;
  const waitingBor = active.filter((a) => state.deliberation[a.id]?.outcome === DELIB.REC && !state.bor[a.id]).length;
  const unsaved = Object.keys(f).filter((k) => f[k] !== base[k]).length;
  const changed = unsaved > 0;
  const orientationLocked = isPast(state.cycle.orientation);
  const lastChange = state.activity.find((x) => /promotion cycle/i.test(x.text));
  const orderOk = f.orientation && f.deadline && f.resubmissionDeadline && f.deliberation && f.revisionDeadline && f.orientation < f.deadline && f.deadline < f.resubmissionDeadline && f.resubmissionDeadline < f.deliberation && f.deliberation < f.revisionDeadline;
  const sent = active.filter((a) => a.orientationSent).length;
  const history = state.activity.filter((x) => /cycle/i.test(x.text)).slice(0, 4);
  const past = [...new Map(state.archive.map((r) => [`${r.year} ${r.quarter}`, r])).values()].reverse().slice(0, 4);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setSaved(false); };
  function submit(e) {
    e.preventDefault();
    const er = {};
    if (!f.ay.trim()) er.ay = 'Enter the academic year.';
    for (const [k, l] of [['orientation', 'orientation date'], ['deadline', 'submission deadline'], ['deliberation', 'deliberation date'], ['resubmissionDeadline', 'resubmission deadline'], ['revisionDeadline', 'revision deadline'], ['resubmissionTime', 'resubmission deadline time'], ['deadlineTime', 'submission deadline time'], ['revisionTime', 'revision deadline time']]) if (!f[k]) er[k] = `Choose the ${l}.`;
    if (!er.orientation && !er.deadline && f.deadline <= f.orientation) er.deadline = 'The deadline must be after the orientation.';
    if (!er.deadline && !er.resubmissionDeadline && f.resubmissionDeadline <= f.deadline) er.resubmissionDeadline = 'The resubmission deadline must be after the submission deadline.';
    if (!er.resubmissionDeadline && !er.deliberation && f.deliberation <= f.resubmissionDeadline) er.deliberation = 'The deliberation must be after the resubmission deadline.';
    if (!er.deliberation && !er.revisionDeadline && f.revisionDeadline <= f.deliberation) er.revisionDeadline = 'The revision deadline must be after the deliberation.';
    setErrs(er);
    if (Object.keys(er).length) return;
    actions.setCycle(f);
    setSaved(true);
  }
  return (
    <>
      <PageHeader title="Promotion Cycle" sub="Dates shown to every applicant." />
      {saved && <Banner tone="success" title="Cycle saved">Applicants now see the new dates. The change is recorded in the Activity Log.</Banner>}
      <div className="cycle-grid">
        <div className="stack" style={{ gap: 16 }}>
          <Card>
            <div className="row-between">
              <h2 className="h-title">{state.cycle.ay} <Badge tone={state.cycleClosed ? 'gray' : 'green'}>{state.cycleClosed ? 'Closed' : 'Active'}</Badge></h2>
              <Button variant="secondary" disabled={!ready.length} onClick={() => { setSure(false); setClosing(true); }}>Close cycle{ready.length ? ` (${ready.length})` : ''}</Button>
            </div>
            <p className="small muted">{ready.length ? 'Close cycle is available because deliberated applications are ready to archive.' : 'Close cycle becomes available after the deliberation, and after the BOR decision for those recommended for promotion.'} Closing archives them under <strong>{periodLabel(period)}</strong>; For Correction applicants roll over to <strong>{periodLabel(next)}</strong>.{lastChange && <> Last changed by HRMD Office on {lastChange.at}.</>}</p>
            {waitingBor > 0 && <Banner tone="warn">{waitingBor} applicant{waitingBor > 1 ? 's' : ''} recommended for promotion {waitingBor > 1 ? 'are' : 'is'} still waiting for the BOR decision and stay{waitingBor > 1 ? '' : 's'} in this cycle until it is recorded.</Banner>}
          </Card>
          <Card title="Edit cycle dates" action={<Badge tone={changed ? 'yellow' : 'gray'}>{changed ? `${unsaved} unsaved change${unsaved > 1 ? 's' : ''}` : 'Nothing changed yet'}</Badge>}>
            <Banner>Deadlines are enforced. New submissions close after the submission deadline, and resubmissions and corrections close after the revision deadline. Move a date here to reopen them.</Banner>
            <form className="form" onSubmit={submit} noValidate>
              <div className="form-grid">
                <Input label="Academic year" value={f.ay} error={errs.ay} hint="Set when the cycle was created." onChange={set('ay')} />
                <Input label="Orientation date" type="date" value={f.orientation} error={errs.orientation} disabled={orientationLocked} hint={orientationLocked ? 'Locked because this date has passed.' : 'If a campus event moves the orientation, edit the date here.'} onChange={set('orientation')} />
                <div className="date-time">
                  <Input label="Submission deadline" type="date" value={f.deadline} error={errs.deadline} onChange={set('deadline')} />
                  <Input label={"\u00a0"} type="time" aria-label="Submission deadline time" value={f.deadlineTime} error={errs.deadlineTime} onChange={set('deadlineTime')} />
                </div>
                <div className="date-time">
                  <Input label="Resubmission deadline" type="date" value={f.resubmissionDeadline || ''} error={errs.resubmissionDeadline} onChange={set('resubmissionDeadline')} />
                  <Input label={"\u00a0"} type="time" aria-label="Resubmission deadline time" value={f.resubmissionTime} error={errs.resubmissionTime} onChange={set('resubmissionTime')} />
                </div>
                <Input label="Deliberation date" type="date" value={f.deliberation} error={errs.deliberation} hint="Last Wednesday of the first month of the quarter (CAPP meeting rule)." onChange={set('deliberation')} />
                <div className="date-time">
                  <Input label="Revision deadline" type="date" value={f.revisionDeadline} error={errs.revisionDeadline} onChange={set('revisionDeadline')} />
                  <Input label={"\u00a0"} type="time" aria-label="Revision deadline time" value={f.revisionTime} error={errs.revisionTime} onChange={set('revisionTime')} />
                </div>
              </div>
              {orderOk && <Banner tone="success">Date order check passed: Orientation, Submission, Resubmission, Deliberation, Revision.</Banner>}
              <Banner tone="warn"><strong>Before you save:</strong> moving a deadline later reopens it for all applicants. Applicants see the new dates right away.</Banner>
              <div className="row-between">
                <div className="row"><Button type="submit" disabled={!changed}>Save changes</Button><Button variant="secondary" type="button" disabled={!changed} onClick={() => { setF(base); setErrs({}); }}>Cancel</Button></div>
                <span className="small muted">Every change is recorded in the Activity Log.</span>
              </div>
            </form>
          </Card>
        </div>
        <div className="stack" style={{ gap: 16 }}>
          <Card title="What applicants see">
            <KV items={[['Orientation', fmtDate(state.cycle.orientation)], ['Submission deadline', fmtDeadline(state.cycle.deadline, state.cycle.deadlineTime)], ['Resubmission deadline', state.cycle.resubmissionDeadline ? fmtDeadline(state.cycle.resubmissionDeadline, state.cycle.resubmissionTime) : 'Not set'], ['Deliberation', fmtDate(state.cycle.deliberation)], ['Revision deadline', fmtDeadline(state.cycle.revisionDeadline, state.cycle.revisionTime)]]} />
            <p className="small muted">Preview of the applicant view. Saved dates only.</p>
          </Card>
          <Card title="Orientation" action={<Badge tone={sent === active.length ? 'green' : 'blue'}>{sent === active.length ? 'All sent' : sent ? 'Partly sent' : 'Not sent'}</Badge>}>
            <div className="row-between"><span className="small">Sent to {sent} of {active.length} recorded applicants.{active.length - sent ? ` ${active.length - sent} not sent yet.` : ''}</span><Link className="link-plain" to="/hrmd/applicants">Applicants</Link></div>
          </Card>
          <Card title="Change history" action={<Link className="link-plain" to="/hrmd/activity">Activity Log</Link>}>
            {history.length ? <div className="list">{history.map((x) => <div key={x.id}><p className="small">{x.text.replace(/^HRMD /, '').replace(/^./, (c) => c.toUpperCase())}</p><p className="small muted">HRMD Office · {x.at}</p></div>)}</div> : <p className="small muted">No changes yet.</p>}
          </Card>
          <Card title="Past cycles">
            {past.length ? <div className="list">{past.map((r) => <div className="row-between" key={`${r.year}${r.quarter}`}><span className="small">{periodLabel(r)}</span><Link className="link-plain" to="/hrmd/archive">View</Link></div>)}</div> : <p className="small muted">No closed cycles yet. Cycles you close appear here as read-only records.</p>}
          </Card>
        </div>
      </div>
      {closing && (
        <Modal title={`Close ${periodLabel(period)}?`} onClose={() => setClosing(false)} actions={<><Button variant="secondary" onClick={() => setClosing(false)}>Cancel</Button><Button disabled={!sure} onClick={() => { setClosed(actions.closeCycle()); setClosing(false); }}>Close cycle</Button></>}>
          <p className="small muted">Closing ends this cycle for good.</p>
          <ul className="small">
            <li>{ready.length} application{ready.length > 1 ? 's move' : ' moves'} to the Records Archive ({periodLabel(period)}).</li>
            {deferred > 0 && <li>The For Correction applicant{deferred > 1 ? 's roll' : ' rolls'} over to {periodLabel(next)}.</li>}
            <li>Archived records become read-only.</li>
          </ul>
          <Check checked={sure} onChange={(e) => setSure(e.target.checked)}>I understand this cannot be undone</Check>
          <p className="small muted">The closing is recorded in the Activity Log.</p>
        </Modal>
      )}
      {closed && <Notice title="Cycle closed" onClose={() => setClosed(null)}>{closed.count} application{closed.count > 1 ? 's were' : ' was'} archived under {periodLabel(closed.period)}.{closed.rolled ? ` ${closed.rolled} rolled over to ${periodLabel(closed.next)}.` : ''} Open Records Archive to view them.</Notice>}
    </>
  );
}