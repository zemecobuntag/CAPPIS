import { useState } from 'react';
import { useStore } from '../../store.jsx';
import { isEmail } from '../../lib/format.js';
import { Badge, Banner, Button, Card, Input, PageHeader, Select } from '../../components/ui.jsx';
import { RANK_NAMES } from '../../lib/points.js';
import { activeApplicants } from '../../data/mock.js';

export function Applicants() {
  const { state, actions } = useStore();
  const empty = { name: '', email: '', college: '', rank: 'Assistant Professor', appliedRank: 'Associate Professor' };
  const [f, setF] = useState(empty);
  const [errs, setErrs] = useState({});
  const [msg, setMsg] = useState(null);
  const pending = activeApplicants(state).filter((a) => !a.orientationSent).length;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 3) er.name = 'Enter the full name.';
    if (!isEmail(f.email)) er.email = 'Enter a valid email address.';
    else if (!f.email.trim().toLowerCase().endsWith('@msunaawan.edu.ph')) er.email = 'Use the institutional email (@msunaawan.edu.ph).';
    if (!f.college.trim()) er.college = 'Enter the college or department.';
    if (RANK_NAMES.indexOf(f.appliedRank) <= RANK_NAMES.indexOf(f.rank)) er.appliedRank = 'Rank applied for must be higher than the current rank.';
    setErrs(er);
    setMsg(null);
    if (Object.keys(er).length) return;
    const r = actions.recordApplicant(f);
    if (r.ok) { setMsg({ tone: 'success', text: `${r.name} was recorded as an applicant.` }); setF(empty); }
    else setErrs({ email: r.error });
  }
  return (
    <>
      <PageHeader title="Applicants" sub={`${activeApplicants(state).length} recorded applicants`} actions={<Button variant="secondary" disabled={!pending} onClick={() => { const n = actions.sendOrientation(); setMsg({ tone: 'success', text: `Orientation sent to ${n} applicant${n > 1 ? 's' : ''}.` }); }}>Send Orientation{pending ? ` (${pending})` : ''}</Button>} />
      {msg && <Banner tone={msg.tone}>{msg.text}</Banner>}
      <Card title="Record an applicant">
        <form className="form" onSubmit={submit} noValidate>
          <div className="form-grid">
            <Input label="Full name" value={f.name} error={errs.name} onChange={set('name')} />
            <Input label="Institutional email" type="email" placeholder="name@msunaawan.edu.ph" value={f.email} error={errs.email} onChange={set('email')} />
            <Input label="College or department" value={f.college} error={errs.college} onChange={set('college')} />
            <Select label="Current rank" options={RANK_NAMES} value={f.rank} onChange={set('rank')} />
            <Select label="Rank applied for" options={RANK_NAMES} value={f.appliedRank} error={errs.appliedRank} onChange={set('appliedRank')} />
          </div>
          <Button type="submit">Record applicant</Button>
        </form>
      </Card>
      <div className="list">
        {activeApplicants(state).map((a) => (
          <div className="item" key={a.id}>
            <div className="item-main">
              <strong>{a.fullName || a.name}</strong>
              <span className="small muted">{a.college} · {a.rank} to {a.appliedRank}</span>
              <span className="small muted">{a.email}</span>
            </div>
            <span className="row">
              {a.type === 'new_recruit' && <Badge tone="blue">New recruit</Badge>}
              <Badge tone={a.activated ? 'green' : 'yellow'}>{a.activated ? 'Active' : 'Not activated'}</Badge>
              {!a.activated && <Button size="sm" variant="secondary" onClick={() => { actions.resendLink(a.id); setMsg({ tone: 'success', text: `Activation link resent to ${a.name}.` }); }}>Resend link</Button>}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}
