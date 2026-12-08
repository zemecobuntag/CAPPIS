import { useState } from 'react';
import { Badge, Banner, Button, Card, Empty, FilePicker, KV, Notice, PageHeader, validateFile } from '../../components/ui.jsx';
import { fmtDate, isPast } from '../../lib/format.js';
import { useMine } from './shared.jsx';
import { BOR, DELIB, OUTCOME_TONE } from '../../data/outcomes.js';

export function Revisions() {
  const { state, actions, applicant, journey } = useMine();
  const [file, setFile] = useState(null);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const delib = state.deliberation[applicant.id];
  const deadline = delib?.revisionDeadline || state.cycle.revisionDeadline;
  const closedRev = isPast(deadline);
  function submit() {
    const m = validateFile(file);
    setErr(m);
    if (!m) { actions.submitRevision(applicant.id, file); setDone(true); setFile(null); }
  }
  return (
    <>
      <PageHeader title="Final Revisions" />
      <Banner tone="warn" title={`Last day: ${fmtDate(deadline)}`}>
        Revisions are due within 3 to 5 days after the deliberation.
      </Banner>
      {!delib ? (
        <Empty title="Revisions are not open yet">They open after HRMD records the deliberation outcome ({fmtDate(state.cycle.deliberation)}).</Empty>
      ) : (
        <>
          {delib.corrections && <Card title="Required corrections"><p>{delib.corrections}</p></Card>}
          <Card title="Upload revised document">
            {journey.revisionFile && <p>Last upload: <strong>{journey.revisionFile.name}</strong></p>}
            {closedRev ? <p className="muted">The revision deadline has passed, so uploads are closed. Contact HRMD.</p> : (
              <>
                <FilePicker label="Revised document" value={file} error={err} onChange={(f) => { setFile(f); setErr(''); }} />
                <Button onClick={submit}>Submit revision</Button>
              </>
            )}
          </Card>
        </>
      )}
      {done && <Notice title="Revision submitted" onClose={() => setDone(false)}>HRMD can see your revised document.</Notice>}
    </>
  );
}

export function Outcome() {
  const { state, applicant } = useMine();
  const d = state.deliberation[applicant.id];
  const b = state.bor[applicant.id];
  const notes = state.notifications[applicant.id] || [];
  return (
    <>
      <PageHeader title="Outcome & Notices" />
      {!d ? (
        <Empty title="No outcome yet">Your outcome appears here after the deliberation on {fmtDate(state.cycle.deliberation)}.</Empty>
      ) : (
        <Card title="Deliberation outcome">
          <div className="row"><Badge tone={OUTCOME_TONE[d.outcome] || 'gray'}>{d.outcome}</Badge><span className="small muted">{d.at}</span></div>
          {d.remarks && <p>{d.remarks}</p>}
          {d.corrections && <KV items={[['Required corrections', d.corrections], ['Revision deadline', fmtDate(d.revisionDeadline)]]} />}
          {b ? <KV items={[['BOR decision', b.decision || BOR.YES], ['BOR resolution', b.number], ['Resolution date', fmtDate(b.date)]]} /> : d.outcome === DELIB.REC && <p className="muted">The BOR decision will appear here once HRMD records it.</p>}
        </Card>
      )}
      <Card title="Notices">
        {notes.length === 0 ? <p className="muted">No notices yet.</p> : notes.map((n) => <div key={n.id}><p>{n.text}</p><p className="small muted">{n.at}</p></div>)}
      </Card>
    </>
  );
}

export function Notifications() {
  const { state, actions, applicant } = useMine();
  const notes = state.notifications[applicant.id] || [];
  return (
    <>
      <PageHeader title="Notifications" actions={notes.some((n) => !n.read) && <Button variant="secondary" onClick={() => actions.markRead(applicant.id)}>Mark all as read</Button>} />
      {notes.length === 0 ? (
        <Empty title="No notifications">Updates about your application show up here.</Empty>
      ) : (
        <div className="list">
          {notes.map((n) => (
            <div className="item" key={n.id}>
              <div className="item-main"><p>{n.text}</p><p className="small muted">{n.at}</p></div>
              {!n.read && <Badge tone="yellow">New</Badge>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
