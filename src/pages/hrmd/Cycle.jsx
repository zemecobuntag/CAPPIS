import { useState } from 'react';
import { useStore } from '../../store.jsx';
import { Banner, Button, Card, Confirm, Input, Notice, PageHeader } from '../../components/ui.jsx';
import { activeApplicants, DELIB } from '../../data/mock.js';
import { nextQuarter, periodLabel, quarterOf } from '../../data/archive.js';

export function Cycle() {
  const { state, actions } = useStore();
  const [f, setF] = useState(state.cycle);
  const [errs, setErrs] = useState({});
  const [saved, setSaved] = useState(false);
  const [closing, setClosing] = useState(false);
  const [closed, setClosed] = useState(null);
  const period = quarterOf(state.cycle.deadline);
  const next = nextQuarter(period);
  const active = activeApplicants(state);
  const ready = active.filter((a) => state.deliberation[a.id] && (state.deliberation[a.id].outcome !== DELIB.REC || state.bor[a.id]));
  const deferred = ready.filter((a) => state.deliberation[a.id].outcome === DELIB.CORR).length;
  const waitingBor = active.filter((a) => state.deliberation[a.id]?.outcome === DELIB.REC && !state.bor[a.id]).length;
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setSaved(false); };
  function submit(e) {
    e.preventDefault();
    const er = {};
    if (!f.ay.trim()) er.ay = 'Enter the academic year.';
    for (const [k, l] of [['orientation', 'orientation date'], ['deadline', 'submission deadline'], ['deliberation', 'deliberation date'], ['revisionDeadline', 'revision deadline']]) if (!f[k]) er[k] = `Choose the ${l}.`;
    if (!er.orientation && !er.deadline && f.deadline <= f.orientation) er.deadline = 'The deadline must be after the orientation.';
    if (!er.deadline && !er.deliberation && f.deliberation <= f.deadline) er.deliberation = 'The deliberation must be after the submission deadline.';
    if (!er.deliberation && !er.revisionDeadline && f.revisionDeadline <= f.deliberation) er.revisionDeadline = 'The revision deadline must be after the deliberation.';
    setErrs(er);
    if (Object.keys(er).length) return;
    actions.setCycle(f);
    setSaved(true);
  }
  return (
    <>
      <PageHeader title="Promotion Cycle" sub="Dates shown to every applicant." />
      <Banner title="Deadlines are enforced">New submissions close after the submission deadline, and resubmissions and final revisions close after the revision deadline. Move a date here to reopen them.</Banner>
      <Banner>The CAPP meeting is held on the last Wednesday of the first month of the quarter. If a campus event moves the orientation, edit the date here.</Banner>
      {saved && <Banner tone="success" title="Cycle saved">Applicants now see the new dates.</Banner>}
      <Card>
        <form className="form" onSubmit={submit} noValidate>
          <div className="form-grid">
            <Input label="Academic year" value={f.ay} error={errs.ay} onChange={set('ay')} />
            <Input label="Orientation date" type="date" value={f.orientation} error={errs.orientation} onChange={set('orientation')} />
            <Input label="Submission deadline" type="date" value={f.deadline} error={errs.deadline} onChange={set('deadline')} />
            <Input label="Deliberation date" type="date" value={f.deliberation} error={errs.deliberation} onChange={set('deliberation')} />
            <Input label="Revision deadline" type="date" value={f.revisionDeadline} error={errs.revisionDeadline} hint="3 to 5 days after the deliberation." onChange={set('revisionDeadline')} />
          </div>
          <Button type="submit">Save cycle</Button>
        </form>
      </Card>
      <Card title="Close cycle">
        <p className="muted">Closing moves every deliberated application to the Records Archive under <strong>{periodLabel(period)}</strong>. For Correction applicants roll over to <strong>{periodLabel(next)}</strong>.</p>
        {waitingBor > 0 && <Banner tone="warn">{waitingBor} applicant{waitingBor > 1 ? 's' : ''} recommended for promotion {waitingBor > 1 ? 'are' : 'is'} still waiting for the BOR decision and stay{waitingBor > 1 ? '' : 's'} in this cycle until it is recorded.</Banner>}
        <Button variant="secondary" disabled={!ready.length} onClick={() => setClosing(true)}>Close cycle{ready.length ? ` (${ready.length})` : ''}</Button>
        {!ready.length && <p className="small muted">Nothing to archive yet. Applications can be archived after the deliberation, and those recommended for promotion after the BOR decision.</p>}
      </Card>
      {closing && (
        <Confirm title={`Close the ${periodLabel(period)} cycle?`} confirmLabel="Close cycle" onCancel={() => setClosing(false)} onConfirm={() => { setClosed(actions.closeCycle()); setClosing(false); }}>
          {ready.length} application{ready.length > 1 ? 's move' : ' moves'} to the Records Archive ({periodLabel(period)}).{deferred ? ` The For Correction applicant${deferred > 1 ? 's' : ''} also roll${deferred > 1 ? '' : 's'} over to ${periodLabel(next)}.` : ''} Archived records become read-only.
        </Confirm>
      )}
      {closed && <Notice title="Cycle closed" onClose={() => setClosed(null)}>{closed.count} application{closed.count > 1 ? 's were' : ' was'} archived under {periodLabel(closed.period)}.{closed.rolled ? ` ${closed.rolled} rolled over to ${periodLabel(closed.next)}.` : ''} Open Records Archive to view them.</Notice>}
    </>
  );
}
