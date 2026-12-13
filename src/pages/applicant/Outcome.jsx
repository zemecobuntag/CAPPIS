import { useState } from 'react';
import { Badge, Banner, Button, Card, Confirm, Empty, KV, Notice, PageHeader, Textarea, validateFile } from '../../components/ui.jsx';
import { fmtDate, isPast } from '../../lib/format.js';
import { useMine } from './shared.jsx';
import { BOR, DELIB, OUTCOME_TONE } from '../../data/outcomes.js';
import { statusOf } from '../../data/mock.js';

// A20/A21 · Final revisions after deliberation. HRMD writes one revision per line.
const daysLeft = (iso) => Math.max(0, Math.ceil((new Date(`${iso}T23:59:59`) - new Date()) / 86400000));

export function Revisions() {
  const { state, actions, applicant, journey } = useMine();
  const delib = state.deliberation[applicant.id];
  const saved = journey.revision;
  const [files, setFiles] = useState(saved?.files || {});
  const [note, setNote] = useState(saved?.note || '');
  const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState('');
  const deadlineIso = delib?.revisionDeadline || state.cycle.revisionDeadline;
  const deadline = `${fmtDate(deadlineIso)}, 5:00 PM`;
  const closed = isPast(deadlineIso);
  const items = (delib?.corrections || '').split('\n').map((t) => t.replace(/^\s*([-•*]|\d+[.)])\s*/, '').trim()).filter(Boolean);
  const ready = items.filter((_, i) => files[i]).length;
  const status = closed ? 'Revision closed' : statusOf(applicant, state);
  const activity = state.activity.filter((a) => a.text.includes(applicant.name)).slice(0, 3);

  function pick(i) {
    return (e) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f) return;
      const m = validateFile(f);
      setErr(m);
      if (!m) setFiles({ ...files, [i]: { name: f.name, size: f.size } });
    };
  }
  function itemState(i) {
    if (saved?.submitted && files[i] && files[i] === saved.files[i]) return ['Submitted', 'green'];
    if (closed) return ['Not submitted', 'gray'];
    return files[i] ? ['Ready', 'green'] : ['To do', 'gray'];
  }

  return (
    <>
      <PageHeader title="Final revisions after deliberation" sub={delib ? `The committee deliberated on your application on ${fmtDate(state.cycle.deliberation)}` : undefined} actions={delib && <Badge tone={closed ? 'red' : 'blue'}>{status}</Badge>} />
      {!delib ? (
        <Empty title="Final revisions are not open yet">They open after HRMD records the deliberation outcome ({fmtDate(state.cycle.deliberation)}).</Empty>
      ) : items.length === 0 ? (
        <Empty title="No revisions requested">The committee did not ask for any final revisions.</Empty>
      ) : (
        <>
          {closed ? (
            <Banner tone="error" title="Final revisions are closed">The revision deadline was {deadline}, and late revisions are not accepted. Your application goes to the BOR as deliberated.</Banner>
          ) : (
            <Banner title={`You can submit final revisions until ${deadline} · ${daysLeft(deadlineIso)} days left`}>Submit only the revisions the committee asked for. Each one is recorded in the Process Activity Log.</Banner>
          )}
          <div className="journey">
            <Card title="Revisions requested by the committee">
              <p className="small muted">From the deliberation on {fmtDate(state.cycle.deliberation)}</p>
              {items.map((text, i) => {
                const [label, tone] = itemState(i);
                return (
                  <div className="rev-item" key={i}>
                    <div className="row-between">
                      <strong>Revision {i + 1} of {items.length}</strong>
                      <Badge tone={tone}>{label}</Badge>
                    </div>
                    <p className="quote">&quot;{text}&quot;</p>
                    <div className="doc-row">
                      <div className="item-main">
                        {files[i] ? <p className="small link">Attached: {files[i].name}</p> : <p className="small muted">No file yet</p>}
                      </div>
                      <label className={`btn btn-secondary btn-sm${closed ? ' disabled' : ''}`} aria-disabled={closed}>
                        {files[i] ? 'Replace' : 'Upload file'}
                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={pick(i)} disabled={closed} hidden />
                      </label>
                    </div>
                  </div>
                );
              })}
              {err && <p className="small error-text">{err}</p>}
              <Textarea label="Note to the committee (optional)" placeholder="Add context for your revisions" rows={2} value={note} onChange={(e) => setNote(e.target.value)} disabled={closed} />
            </Card>
            <aside className="stack">
              <Card title="Submit final revisions">
                <KV items={[
                  ['Revision deadline', deadline],
                  ['Ready', `${ready} of ${items.length}`],
                  ['Status', <Badge key="s" tone={closed ? 'red' : 'blue'}>{closed ? 'Closed' : status}</Badge>],
                ]} />
                <div className="stack">
                  <Button onClick={() => (ready ? setConfirm(true) : setErr('Upload at least one revised file to submit.'))} disabled={closed}>Submit final revisions</Button>
                  <Button variant="secondary" onClick={() => { actions.saveRevision(applicant.id, files, note.trim(), false); setMsg('Draft saved'); }} disabled={closed}>Save draft</Button>
                </div>
                <p className="small muted">{closed ? 'Submitting is turned off after the revision deadline.' : 'You can submit more than once before the deadline.'}</p>
              </Card>
              <Card title="Process Activity Log">
                {activity.length === 0 ? <p className="muted">No activity yet.</p> : (
                  <ul className="activity">
                    {activity.map((a) => <li key={a.id}>{a.text}<br /><span className="small muted">{a.at}</span></li>)}
                  </ul>
                )}
              </Card>
            </aside>
          </div>
        </>
      )}
      {confirm && (
        <Confirm title="Submit final revisions?" confirmLabel="Submit" onCancel={() => setConfirm(false)} onConfirm={() => { actions.saveRevision(applicant.id, files, note.trim(), true); setConfirm(false); setMsg('Final revisions submitted'); }}>
          {ready} of {items.length} revisions will be sent to HRMD. You can submit again before {deadline}.
        </Confirm>
      )}
      {msg && <Notice title={msg} onClose={() => setMsg('')}>{msg === 'Draft saved' ? 'Your draft is not submitted yet.' : 'HRMD can see your revised files.'}</Notice>}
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
      <PageHeader title="Outcome" />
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