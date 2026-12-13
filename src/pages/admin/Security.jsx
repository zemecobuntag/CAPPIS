import { useState } from 'react';
import { useStore } from '../../store.jsx';
import { Banner, Empty, Input } from '../../components/ui.jsx';

// Figma S1: read-only table of security events with a search filter.
export function Security() {
  const { state } = useStore();
  const [q, setQ] = useState('');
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
              <thead><tr><th scope="col">Date &amp; time</th><th scope="col">Event</th></tr></thead>
              <tbody>{rows.map((x) => <tr key={x.id}><td>{x.at}</td><td>{x.text}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      <p className="small muted">Showing {rows.length} of {state.security.length} entries.</p>
    </>
  );
}