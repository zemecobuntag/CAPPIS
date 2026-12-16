import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../../store.jsx';
import { fmtDate, isEmail, isPast } from '../../lib/format.js';
import { Badge, Banner, Button, Card, Confirm, Empty, Input, KV, Modal, Notice, PageHeader, Select } from '../../components/ui.jsx';
import { RANK_NAMES, fmt } from '../../lib/points.js';
import { activeApplicants, appliedOf, rankOf, statusOf } from '../../data/mock.js';
import { submissionItems } from '../../lib/items.js';
import { evName } from './shared.jsx';
import { PAST_CYCLES } from '../../data/pastCycles.js';

const short = (iso) => fmtDate(iso).replace(/, \d{4}$/, '');
const STATUSES = ['All statuses', 'Active', 'Not registered', 'Orientation not sent'];

// Activation links stop working at the submission deadline (Figma H3.6).
const deadlinePassed = (cycle) => isPast(cycle.deadline, cycle.deadlineTime);

function accountLine(a, cycle) {
  if (a.accountText) return a.accountText;
  if (a.activated) return 'Existing account';
  const passed = deadlinePassed(cycle);
  if (!a.orientationSent) return passed ? 'Orientation not sent · deadline passed' : 'Orientation not sent yet';
  return `Orientation sent ${short(a.orientationAt || cycle.orientation)} · link ${passed ? 'expired' : 'expires'} ${fmtDate(cycle.deadline)}`;
}

function accountBadge(a, cycle) {
  if (a.accountText) return <Badge tone={a.activated ? 'green' : 'yellow'}>{a.activated ? 'Active' : 'Not registered'}</Badge>;
  if (a.activated) return <Badge tone="green">Active</Badge>;
  if (a.orientationSent && deadlinePassed(cycle)) return <Badge tone="red">Link expired</Badge>;
  return <Badge tone="yellow">Not registered</Badge>;
}

// Figma H3.2 · Record applicant pop-up.
function RecordApplicant({ onClose, onDone }) {
  const { state, actions } = useStore();
  const colleges = [...new Set(activeApplicants(state).map((a) => a.college))].sort();
  const [f, setF] = useState({ name: '', employeeId: '', email: '', college: '', rank: '', appliedRank: '' });
  const [errs, setErrs] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, ...(k === 'rank' ? { appliedRank: '' } : {}) });
  const above = f.rank ? RANK_NAMES.slice(RANK_NAMES.indexOf(f.rank) + 1) : [];
  function submit() {
    const er = {};
    if (f.name.trim().length < 3) er.name = 'Enter the full name.';
    if (!/^\d{4}-\d{4}$/.test(f.employeeId.trim())) er.employeeId = 'Use the format 2014-0385.';
    if (!isEmail(f.email)) er.email = 'Enter a valid email address.';
    else if (!f.email.trim().toLowerCase().endsWith('@msunaawan.edu.ph')) er.email = 'Must end in @msunaawan.edu.ph.';
    if (!f.college) er.college = 'Choose the college.';
    if (!f.rank) er.rank = 'Choose the current rank.';
    if (!f.appliedRank) er.appliedRank = 'Choose the rank applied for.';
    setErrs(er);
    if (Object.keys(er).length) return;
    const r = actions.recordApplicant(f);
    if (r.ok) onDone(r.name);
    else setErrs({ [r.field]: r.error });
  }
  return (
    <Modal title="Record applicant" onClose={onClose} actions={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>Record applicant</Button></>}>
      <p className="small muted">Enter the details exactly as written on the paper document. Fields marked * are required.</p>
      <div className="form">
        <Input label="Full name *" placeholder="First name, middle initial, last name" value={f.name} error={errs.name} onChange={set('name')} />
        <div className="form-grid">
          <Input label="Employee ID *" placeholder="2014-0385" value={f.employeeId} error={errs.employeeId} hint="Checked for duplicates when you continue." onChange={set('employeeId')} />
          <Input label="Institutional email *" type="email" placeholder="name@msunaawan.edu.ph" value={f.email} error={errs.email} hint="Must end in @msunaawan.edu.ph. The orientation email with the activation link goes here." onChange={set('email')} />
        </div>
        <Select label="College *" options={[{ value: '', label: 'Select college' }, ...colleges]} value={f.college} error={errs.college} onChange={set('college')} />
        <div className="form-grid">
          <Select label="Current rank *" options={[{ value: '', label: 'Select rank' }, ...RANK_NAMES.slice(0, -1)]} value={f.rank} error={errs.rank} onChange={set('rank')} />
          <Select label="Rank applied for *" options={[{ value: '', label: 'Select rank' }, ...above]} value={f.appliedRank} error={errs.appliedRank} hint="Only ranks above the current rank are offered." onChange={set('appliedRank')} />
        </div>
      </div>
      <p className="small muted">Recording sends no email. The applicant gets their activation link when you send the orientation.</p>
    </Modal>
  );
}

export function Applicants() {
  const { state, actions } = useStore();
  // A closed cycle is shown read-only with everyone it had, archived records included (Figma H3.7).
  const [view, setView] = useState('current');
  const past = PAST_CYCLES.find((c) => c.ay === view);
  const closed = state.cycleClosed === true || !!past;
  const passed = deadlinePassed(state.cycle);
  const ay = past ? past.ay : state.cycle.ay;
  const all = past ? past.applicants : state.cycleClosed === true ? state.applicants : activeApplicants(state);
  const colleges = ['All colleges', ...new Set(all.map((a) => a.college))];
  const [q, setQ] = useState('');
  const [college, setCollege] = useState('All colleges');
  const [status, setStatus] = useState('All statuses');
  const [sel, setSel] = useState([]);
  const [sheet, setSheet] = useState(null);
  const [notice, setNotice] = useState(null);
  const match = (a) => (college === 'All colleges' || a.college === college)
    && (status === 'All statuses' || (status === 'Active' ? a.activated : status === 'Not registered' ? !a.activated : !a.orientationSent))
    && `${a.fullName || a.name} ${a.email} ${a.employeeId || ''}`.toLowerCase().includes(q.trim().toLowerCase());
  const list = all.filter(match);
  const toSend = sel.filter((id) => !all.find((a) => a.id === id)?.orientationSent);
  const toggle = (id) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const allOn = list.length > 0 && list.every((a) => sel.includes(a.id));
  return (
    <>
      <PageHeader title="Applicants" sub={`${ay} · ${all.length} recorded applicants`} actions={<>
        <span className="small muted">Cycle</span>
        <select className="filter-input" style={{ minWidth: 210 }} aria-label="Cycle" value={view} onChange={(e) => { setView(e.target.value); setSel([]); setCollege('All colleges'); }}>
          <option value="current">{state.cycle.ay} · {state.cycleClosed === true ? 'Closed' : 'Active'}</option>
          {PAST_CYCLES.map((c) => <option key={c.ay} value={c.ay}>{c.ay} · Closed</option>)}
        </select>
        {!closed && <Button onClick={() => setSheet('record')}>Record applicant</Button>}
      </>} />
      <div className="row">
        <input className="filter-input" style={{ width: 260 }} type="search" aria-label="Search applicants" placeholder="Search name, email or employee ID" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="filter-input" aria-label="Filter by college" value={college} onChange={(e) => setCollege(e.target.value)}>{colleges.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="filter-input" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      {closed ? <Banner>Viewing <strong>{ay}</strong> · Closed · read-only. Recording applicants, sending orientation, and resending links are turned off.</Banner>
        : passed && <Banner>The submission deadline ({fmtDate(state.cycle.deadline)}) has passed. Activation links have expired and sending orientation is turned off.</Banner>}
      {!closed && sel.length > 0 && (
        <div className="select-bar">
          <span><strong>{sel.length} selected</strong> · {toSend.length ? 'orientation not sent yet' : 'orientation already sent'}</span>
          <span className="row">
            <Button className="btn-yellow" disabled={!toSend.length || passed} onClick={() => setSheet('send')}>Send orientation to {toSend.length}</Button>
            <Button variant="secondary" onClick={() => setSel([])}>Clear selection</Button>
          </span>
        </div>
      )}
      {list.length === 0 ? <Empty title="No matching recorded applicant">Try another search or filter.</Empty> : (
        <div className="table-wrap soft wrap"><table>
          <thead><tr>
            {!closed && <th><input type="checkbox" aria-label="Select all" checked={allOn} onChange={() => setSel(allOn ? [] : list.map((a) => a.id))} /></th>}
            <th>Applicant</th><th>Employee ID</th><th>College</th><th>Current rank</th><th>Rank applied for</th><th>Account</th><th>Action</th>
          </tr></thead>
          <tbody>{list.map((a) => (
            <tr key={a.id} className={sel.includes(a.id) ? 'row-selected' : ''}>
              {!closed && <td><input type="checkbox" aria-label={`Select ${a.name}`} checked={sel.includes(a.id)} onChange={() => toggle(a.id)} /></td>}
              <td><strong>{a.name}</strong><br /><span className="small muted">{a.email}</span></td>
              <td>{a.employeeId || '—'}</td>
              <td>{a.college}</td>
              <td>{rankOf(a)}</td>
              <td>{appliedOf(a)}</td>
              <td>{accountBadge(a, state.cycle)}<br /><span className="small muted">{accountLine(a, state.cycle)}</span></td>
              <td><span className="stack-sm">
                {past ? <Button size="sm" disabled title="Past-cycle results are kept in the Records Archive.">View</Button> : <Button size="sm" to={`/hrmd/applicants/${a.id}`}>View</Button>}
                {!closed && !a.activated && a.orientationSent && <Button size="sm" variant="secondary" disabled={passed} onClick={() => { actions.resendLink(a.id); setNotice({ title: 'Activation link resent', text: `${a.name} was sent a new activation link.` }); }}>Resend link</Button>}
              </span></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <p className="small muted">Showing {list.length === all.length ? `all ${all.length}` : `${list.length} of ${all.length}`} applicants</p>
      {sheet === 'record' && <RecordApplicant onClose={() => setSheet(null)} onDone={(name) => { setSheet(null); setNotice({ title: 'Applicant recorded', text: `${name} was recorded. Send the orientation to give them their activation link.` }); }} />}
      {sheet === 'send' && (
        <Confirm title={`Send orientation to ${toSend.length}?`} confirmLabel="Send orientation" onCancel={() => setSheet(null)} onConfirm={() => { const n = actions.sendOrientation(toSend); setSheet(null); setSel([]); setNotice({ title: 'Orientation sent', text: `${n} applicant${n > 1 ? 's were' : ' was'} sent the orientation email.` }); }}>
          {toSend.length} applicant{toSend.length > 1 ? 's' : ''} will receive the orientation email. The email carries the link to register. The link works until {fmtDate(state.cycle.deadline)}, the submission deadline. The send is recorded in the Activity Log.
        </Confirm>
      )}
      {notice && <Notice title={notice.title} label="Done" onClose={() => setNotice(null)}>{notice.text}</Notice>}
    </>
  );
}

// Figma H3.8 · Applicant detail.
export function ApplicantDetail() {
  const { id } = useParams();
  const { state, actions } = useStore();
  const [doc, setDoc] = useState(null);
  const a = state.applicants.find((x) => x.id === id);
  if (!a) return <Empty title="Applicant not found" action={<Button to="/hrmd/applicants">Back to Applicants</Button>}>This record does not exist.</Empty>;
  const ev = state.evaluations[id];
  const del = state.deliberation[id];
  const bor = state.bor[id];
  const step = (done, text, tone = 'green') => <Badge tone={done ? tone : 'gray'}>{text}</Badge>;
  const items = a.progress >= 1 ? submissionItems(a, state.journeys[id]) : [];
  const GROUP = { coa: 'COA', cfp: 'CFP', cred: 'Credentials' };
  return (
    <>
      <Link to="/hrmd/applicants" className="small">← Back to Applicants</Link>
      <PageHeader title={a.fullName || a.name} sub={`Applicant · ${state.cycle.ay} · ${statusOf(a, state)}`} />
      <div className="grid grid-2">
        <Card title="Applicant details">
          <KV items={[
            ['Employee ID', a.employeeId || '—'],
            ['Institutional email', a.email],
            ['College', a.college],
            ['Current rank', a.rank],
            ['Rank applied for', a.appliedRank],
            ['Account', <Badge key="acc" tone={a.activated ? 'green' : 'yellow'}>{a.activated ? 'Active · registered' : 'Not registered'}</Badge>],
            ['Orientation', a.orientationSent ? `Sent ${fmtDate(a.orientationAt || state.cycle.orientation)}` : 'Not sent yet'],
            ['Evaluator', a.evaluatorId ? `${evName(state, a.evaluatorId)}${a.assignedAt ? ` · assigned ${fmtDate(a.assignedAt)}` : ''}` : 'Not assigned'],
          ]} />
        </Card>
        <Card title="Application progress">
          <KV items={[
            ['COA', step(a.progress >= 1, a.progress >= 1 ? 'Submitted' : 'Not submitted')],
            ['CFP requirements', step(a.progress >= 2, a.progress >= 2 ? `Submitted${a.cfpAt ? ` ${fmtDate(a.cfpAt)}` : ''}` : 'Not submitted')],
            ['Credentials', step(a.progress >= 3, a.progress >= 3 ? `Submitted · ${fmt(a.points)} pts` : 'Not submitted')],
            ['Evaluation', ev?.confirmed ? step(true, `${ev.outcome} · ${evName(state, a.evaluatorId)}`) : a.evaluatorId ? step(true, `In progress · ${evName(state, a.evaluatorId)}`) : step(false, 'Waiting for an evaluator')],
            ['Deliberation', del ? step(true, del.outcome) : step(true, `Scheduled ${fmtDate(state.cycle.deliberation)}`, 'yellow')],
            ['BOR decision', bor ? step(true, bor.decision) : step(false, 'Not recorded yet')],
          ]} />
          <p className="small muted">Points are computed by the system and are read-only.</p>
        </Card>
      </div>
      <Card title="Submitted documents">
        {items.length === 0 ? <p className="muted">No documents submitted yet.</p> : (
          <div className="table-wrap plain"><table>
            <tbody>{items.map((i) => (
              <tr key={i.id}>
                <td>{GROUP[i.group]}</td>
                <td>{i.label.replace(/^CFP · /, '')}</td>
                <td className="small muted">{i.file}</td>
                <td><Button size="sm" onClick={() => { actions.viewDocument(a.id, i.label); setDoc(i); }}>View</Button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <p className="small muted">Opening a document is recorded in the Activity Log.</p>
      </Card>
      {doc && (
        <Modal title="Document view" onClose={() => setDoc(null)} actions={<Button onClick={() => setDoc(null)}>Close</Button>}>
          <strong>{doc.label}</strong>
          <p>File: {doc.file}</p>
          <p className="small">Preview is not available in this demo. A real deployment would show the uploaded file here.</p>
        </Modal>
      )}
    </>
  );
}