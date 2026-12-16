import { useState } from 'react';
import { useStore } from '../../store.jsx';
import { Badge, Banner, Button, Card, Empty } from '../../components/ui.jsx';
import { securityRow } from '../../lib/security.js';

const TONE = { Success: 'green', Failed: 'red' };
const splitAt = (at) => { const m = at.match(/^(.+?\d{4}),? (.+)$/); return m ? [m[1], m[2]] : [at, '']; };

// Figma S2 before / after box: the value big, what it is small ("Coordinator · 2 points" → "2 points").
function Change({ label, value, after }) {
  const cut = (value || '').lastIndexOf(' · ');
  const [what, big] = cut > 0 ? [value.slice(0, cut), value.slice(cut + 3)] : ['', value || '—'];
  return <div className={`change-box${after ? ' after' : ''}`}><p className="change-label">{label}</p><p className="change-big">{big}</p>{what && <p className="small muted">{what}</p>}</div>;
}

// Figma S2: one entry, what happened and what changed.
function Entry({ x, no, onBack }) {
  const d = x.detail || {};
  const items = [['Date & time', x.at], ['Performed by', x.whoRole ? `${x.who} (${x.whoRole})` : x.who], ['Event', x.event], ['Target', x.sub ? `${x.target} · ${x.sub}` : x.target],
    ['Takes effect from', d.from], ['Reason', d.reason], ['Reference', d.ref], ['Details', x.detail ? '' : x.text]].filter(([, v]) => v);
  return (
    <>
      <button type="button" className="link-plain small cfp-add" onClick={onBack}>‹ Security Log</button>
      <div className="page-head"><div><h1>{x.event}</h1></div></div>
      <p className="small muted">Entry #{no} · <Badge tone={TONE[x.result]}>{x.result}</Badge></p>
      <Card title="What happened"><dl className="kv">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></Card>
      {(d.before || d.after) && (
        <Card title="What changed">
          <div className="cfp-2"><Change label="Before" value={d.before} /><Change label="After" value={d.after} after /></div>
          <p className="small muted">Applications already in review keep the earlier value.</p>
        </Card>
      )}
    </>
  );
}

// Figma S1: read-only table of security events with event, user, result and date filters.
export function Security() {
  const { state } = useStore();
  const [f, setF] = useState({ event: '', who: '', result: '' });
  const [open, setOpen] = useState(null);
  const all = state.security.map((x, i) => ({ ...x, ...securityRow(x), no: String(state.security.length - i).padStart(4, '0') }));
  const opts = (k) => [...new Set(all.map((x) => x[k]))];
  const rows = all.filter((x) => (!f.event || x.event === f.event) && (!f.who || x.who === f.who) && (!f.result || x.result === f.result));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  if (open) return <Entry x={open} no={open.no} onBack={() => setOpen(null)} />;
  return (
    <>
      <p className="muted">Major actions on accounts, setup and security.</p>
      <Banner title="Read only.">Entries can&apos;t be edited or deleted. Applicant files and evaluation results never appear here.</Banner>
      <div className="row">
        <select className="filter-input" aria-label="Event type" value={f.event} onChange={set('event')}><option value="">Event type</option>{opts('event').map((o) => <option key={o}>{o}</option>)}</select>
        <select className="filter-input" aria-label="Performed by" value={f.who} onChange={set('who')}><option value="">Performed by</option>{opts('who').map((o) => <option key={o}>{o}</option>)}</select>
        <select className="filter-input" aria-label="Result" value={f.result} onChange={set('result')}><option value="">Result</option>{opts('result').map((o) => <option key={o}>{o}</option>)}</select>
      </div>
      {state.security.length === 0 ? <Empty title="No security events">Events appear here as they happen.</Empty>
        : rows.length === 0 ? <Empty title="No matching events">Try another filter.</Empty> : (
          <div className="table-wrap wrap">
            <table>
              <thead><tr><th scope="col">Date &amp; time</th><th scope="col">Performed by</th><th scope="col">Event</th><th scope="col">Target</th><th scope="col">Result</th><th scope="col"><span className="sr-only">Details</span></th></tr></thead>
              <tbody>{rows.map((x) => { const [day, time] = splitAt(x.at); return (
                <tr key={x.id}>
                  <td><strong>{day}</strong><br /><span className="small muted">{time}</span></td>
                  <td><strong>{x.who}</strong>{x.whoRole && <><br /><span className="small muted">{x.whoRole}</span></>}</td>
                  <td><strong>{x.event}</strong></td>
                  <td>{x.target}{x.sub && <><br /><span className="small muted">{x.sub}</span></>}</td>
                  <td><Badge tone={TONE[x.result]}>{x.result}</Badge></td>
                  <td><Button size="sm" variant="ghost" onClick={() => setOpen(x)}>View ›</Button></td>
                </tr>
              ); })}</tbody>
            </table>
          </div>
        )}
      <p className="small muted">Showing {rows.length} of {state.security.length} entries.</p>
    </>
  );
}