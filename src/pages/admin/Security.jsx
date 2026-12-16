import { useState } from 'react';
import { useStore } from '../../store.jsx';
import { Badge, Banner, Button, Empty, Input, Modal } from '../../components/ui.jsx';

// Figma S1: read-only table of security events with a search filter.
export function Security() {
  const { state } = useStore();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const query = q.trim().toLowerCase();
  const rows = state.security.filter((x) => !query || x.text.toLowerCase().includes(query) || x.at.toLowerCase().includes(query));
  return (
    <>
      <p className="muted">Major actions on accounts, setup and security.</p>
      <Banner title="Read only.">Entries can&apos;t be edited or deleted. Applicant files and evaluation results never appear here.</Banner>
      <Input aria-label="Search the log" placeholder="Search by event, name or date" value={q} onChange={(e) => setQ(e.target.value)} />
      {state.security.length === 0 ? <Empty title="No security events">Events appear here as they happen.</Empty>
        : rows.length === 0 ? <Empty title="No matching events">Try another word or date.</Empty> : (
          <div className="table-wrap wrap">
            <table>
              <thead><tr><th scope="col">Date &amp; time</th><th scope="col">Event</th><th scope="col"><span className="sr-only">Details</span></th></tr></thead>
              <tbody>{rows.map((x) => <tr key={x.id}><td>{x.at}</td><td>{x.detail?.event ? <><strong>{x.detail.event}</strong><br /><span className="small muted">{x.detail.target}</span></> : x.text}</td><td><Button size="sm" variant="ghost" onClick={() => setOpen(x)}>View ›</Button></td></tr>)}</tbody>
            </table>
          </div>
        )}
      <p className="small muted">Showing {rows.length} of {state.security.length} entries.</p>
      {open && (
        <Modal title={open.detail?.event || 'Security event'} onClose={() => setOpen(null)} actions={<Button onClick={() => setOpen(null)}>Close</Button>}>
          <p className="small muted">Entry #{String(state.security.length - state.security.indexOf(open)).padStart(4, '0')} · <Badge tone="green">Success</Badge></p>
          <dl className="kv">
            <div><dt>Date &amp; time</dt><dd>{open.at}</dd></div>
            <div><dt>Performed by</dt><dd>{open.detail ? 'System Admin' : '—'}</dd></div>
            <div><dt>Event</dt><dd>{open.detail?.event || open.text}</dd></div>
            {open.detail?.target && <div><dt>Target</dt><dd>{open.detail.target}</dd></div>}
            {open.detail?.from && <div><dt>Takes effect from</dt><dd>{open.detail.from}</dd></div>}
            {open.detail?.reason && <div><dt>Reason</dt><dd>{open.detail.reason}</dd></div>}
            {open.detail?.ref && <div><dt>Reference</dt><dd>{open.detail.ref}</dd></div>}
          </dl>
          {(open.detail?.before || open.detail?.after) && <div className="cfp-2"><div className="cfp-detail small"><strong>BEFORE</strong><br />{open.detail.before || '—'}</div><div className="cfp-detail small"><strong>AFTER</strong><br />{open.detail.after || '—'}</div></div>}
          {open.detail && <p className="small muted">Applications already in review keep the earlier value.</p>}
        </Modal>
      )}
    </>
  );
}