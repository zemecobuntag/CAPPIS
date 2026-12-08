import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BackLink, Badge, Banner, Button, Card, FilePicker, Input, PageHeader, validateFile } from '../../components/ui.jsx';
import { CRITERIA } from '../../lib/points.js';
import { useMine, LockedNotice } from './shared.jsx';

const PREVIOUS = [
  { reuseId: 'f2', title: 'Form 2 · Previous ISRP', criterion: 'education', points: 20 },
  { reuseId: 'f3', title: 'Form 3 · Previous evaluation', criterion: 'experience', points: 6 },
  { reuseId: 'f14', title: 'Form 14', criterion: 'productivity', points: 10 },
];

export function Reuse() {
  const { actions, applicant, journey, open, credsOpen, closed } = useMine();
  const nav = useNavigate();
  const [sel, setSel] = useState([]);
  const [file, setFile] = useState(journey.borForm?.file || null);
  const [number, setNumber] = useState(journey.borForm?.number || '');
  const [date, setDate] = useState(journey.borForm?.date || '');
  const [errs, setErrs] = useState({});
  if (!credsOpen) return <LockedNotice text="Your evaluator must record a Passed CFP outcome first." />;
  const editable = journey.credsSubmitted ? open('cred') : !closed;
  if (!editable) return <LockedNotice text="Credentials can no longer be changed. Check the deadline or contact HRMD." to="/applicant/credentials" />;
  const taken = journey.credentials.map((c) => c.reuseId);
  const hasReused = journey.credentials.some((c) => c.reused);
  const label = (k) => CRITERIA.find((c) => c.key === k).label;

  function submit() {
    const er = {};
    if (!sel.length && !hasReused) er.sel = 'Select at least one document to reuse.';
    const fe = validateFile(file);
    if (fe) er.file = file ? fe : 'Attach the BOR-approved form to reuse credentials.';
    if (!number.trim()) er.number = 'Enter the BOR resolution number.';
    if (!date) er.date = 'Choose the date the BOR approved the form.';
    else if (new Date(date) > new Date()) er.date = 'The date cannot be in the future.';
    setErrs(er);
    if (Object.keys(er).length) return;
    actions.reuseCredentials(applicant.id, PREVIOUS.filter((x) => sel.includes(x.reuseId)).map((x) => ({ ...x, file: null })), { file, number: number.trim(), date });
    nav('/applicant/credentials');
  }
  const toggle = (id) => { setErrs({ ...errs, sel: '' }); setSel(sel.includes(id) ? sel.filter((i) => i !== id) : [...sel, id]); };
  return (
    <>
      <BackLink to="/applicant/credentials">Rank Credentials</BackLink>
      <PageHeader title="Reuse previous credentials" sub="Pick documents from an earlier promotion. A BOR-approved form is required." />
      {errs.sel && <Banner tone="error">{errs.sel}</Banner>}
      <div className="list">
        {PREVIOUS.map((x) => {
          const used = taken.includes(x.reuseId);
          return (
            <label key={x.reuseId} className={`item${sel.includes(x.reuseId) ? ' selected' : ''}`}>
              <input type="checkbox" disabled={used} checked={sel.includes(x.reuseId)} onChange={() => toggle(x.reuseId)} />
              <span className="item-main"><strong>{x.title}</strong><span className="small muted">{label(x.criterion)} · {x.points} raw points</span></span>
              {used && <Badge tone="gray">Already added</Badge>}
            </label>
          );
        })}
      </div>
      <Card title="BOR-approved form (required)">
        <p className="small muted">Proof that the Board of Regents approved the credentials you are reusing. Your evaluator checks it against the reused credentials.</p>
        <FilePicker label="BOR-approved form" value={file} error={errs.file} onChange={(f) => { setFile(f); setErrs({ ...errs, file: '' }); }} />
        <div className="form-grid">
          <Input label="BOR resolution no." value={number} error={errs.number} onChange={(e) => { setNumber(e.target.value); setErrs({ ...errs, number: '' }); }} />
          <Input label="Date approved" type="date" value={date} error={errs.date} onChange={(e) => { setDate(e.target.value); setErrs({ ...errs, date: '' }); }} />
        </div>
      </Card>
      <div className="row"><Button onClick={submit}>{hasReused && !sel.length ? 'Save BOR form' : 'Reuse selected'}</Button><Button variant="secondary" to="/applicant/credentials">Cancel</Button></div>
    </>
  );
}
