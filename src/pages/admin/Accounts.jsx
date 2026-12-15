import { useState } from 'react';
import { useStore } from '../../store.jsx';
import { Badge, Banner, Button, Confirm, Empty, Input, Modal, Notice, Select, Textarea } from '../../components/ui.jsx';
import { isEmail } from '../../lib/format.js';

const ROLE = { admin: 'System Admin', hrmd: 'HRMD', evaluator: 'CAPP Evaluator', applicant: 'Faculty Applicant' };
const STATUS = { active: ['green', 'Active'], restricted: ['red', 'Restricted'], deactivated: ['gray', 'Deactivated'] };
const CREATE_ROLES = [{ value: 'evaluator', label: 'CAPP Evaluator' }, { value: 'hrmd', label: 'HRMD' }, { value: 'applicant', label: 'Faculty Applicant' }];
const EDIT_ROLES = [{ value: 'evaluator', label: 'CAPP Evaluator' }, { value: 'hrmd', label: 'HRMD' }];

// Figma A6 / A7, then A6.1 / A7.1: the form, then a confirm step before saving.
function UserForm({ user, onSave, onClose }) {
  const editing = !!user;
  const [f, setF] = useState({ name: user?.name || '', email: user?.email || '', role: user?.role || 'evaluator', reason: '' });
  const [errs, setErrs] = useState({});
  const [confirming, setConfirming] = useState(false);
  const roleOptions = editing && user.role === 'applicant' ? [{ value: 'applicant', label: 'Faculty Applicant' }] : editing ? EDIT_ROLES : CREATE_ROLES;
  function submit() {
    const er = {};
    if (!f.name.trim()) er.name = 'Enter the full name.';
    if (!editing && !isEmail(f.email)) er.email = 'Enter a valid email address.';
    if (editing && !f.reason.trim()) er.reason = 'Enter a reason for the change.';
    setErrs(er);
    if (!Object.keys(er).length) setConfirming(true);
  }
  if (confirming) {
    return (
      <Confirm title={editing ? `Save changes to ${user.name}?` : 'Create this account?'} confirmLabel={editing ? 'Save changes' : 'Create'} onCancel={() => setConfirming(false)} onConfirm={() => { setConfirming(false); onSave({ ...f, reason: f.reason.trim() }, setErrs); }}>
        Please confirm to continue.
      </Confirm>
    );
  }
  return (
    <Modal title={editing ? 'Edit account' : 'Create account'} onClose={onClose} actions={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>{editing ? 'Save changes' : 'Create account'}</Button></>}>
      <div className="form">
        <Input label="Full name" placeholder="e.g. Maria Santos" value={f.name} error={errs.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        {editing ? (
          <Input label="Campus email" type="email" value={f.email} readOnly disabled hint="🔒 An admin can't change the email of an active account. The user changes it themselves, with confirmation." />
        ) : (
          <Input label="Campus email" type="email" placeholder="name@msunaawan.edu.ph" value={f.email} error={errs.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        )}
        <Select label="Role" value={f.role} error={errs.role} disabled={editing && user.role === 'applicant'} options={roleOptions} onChange={(e) => setF({ ...f, role: e.target.value })} />
        {editing ? (
          <Textarea label="Reason for the change *" placeholder="e.g. Name corrected" value={f.reason} error={errs.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
        ) : (
          <>
            <p className="small muted">Roles you can create: CAPP Evaluator, HRMD, and Faculty Applicant (exception). Applicants normally register themselves.</p>
            <p className="small muted">They get an email to set their own password. You never see or set it.</p>
          </>
        )}
      </div>
    </Modal>
  );
}

// Figma A3 / A4 / A5: confirm with a required reason. A3.1 / A4.1 / A5.1: the result.
const STATUS_STEP = {
  deactivated: {
    title: 'Deactivate this account?', button: 'Deactivate account', ph: 'e.g. Left the institution',
    bullets: [
      'They are signed out right away.',
      'Any links sent to them stop working.',
      'Their past work and log entries stay.',
      'You can reactivate the account later.',
    ],
    done: 'Account deactivated', doneBody: (n) => `${n} can no longer sign in. The change is recorded in the security log.`,
  },
  active: {
    title: 'Reactivate this account?', button: 'Reactivate account', ph: 'e.g. Rejoined the panel',
    bullets: [
      'Their role and history are restored.',
      'A new password setup link is emailed to their campus address.',
      'They can sign in once they have set a new password.',
    ],
    done: 'Account reactivated', doneBody: (n) => `${n} can sign in again after setting a new password. The change is recorded in the security log.`,
  },
  lift: {
    title: 'Lift this restriction?', button: 'Lift restriction', ph: 'e.g. Confirmed with the user',
    bullets: [
      'The account was restricted automatically after repeated failed sign-ins.',
      'Lifting it lets them try again right away with their current password.',
      'The failed-attempt count starts over.',
      'The change is recorded in the Security Log.',
    ],
    done: 'Restriction lifted', doneBody: (n) => `${n} can sign in again. The change is recorded in the security log.`,
  },
};

function StatusConfirm({ step, user, onCancel, onConfirm }) {
  const s = STATUS_STEP[step];
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  return (
    <Modal title={s.title} onClose={onCancel} actions={<><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button variant={step === 'deactivated' ? 'danger' : 'primary'} onClick={() => (reason.trim() ? onConfirm(reason.trim()) : setErr('Enter a reason.'))}>{s.button}</Button></>}>
      <div className="quote"><strong>{user.name}</strong><br /><span className="small muted">{user.email} · {ROLE[user.role]}</span></div>
      <ul className="bullets">{s.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
      <Textarea label="Reason *" placeholder={s.ph} value={reason} error={err} onChange={(e) => { setReason(e.target.value); setErr(''); }} />
    </Modal>
  );
}

export function Accounts() {
  const { state, actions } = useStore();
  const [confirm, setConfirm] = useState(null);
  const [form, setForm] = useState(null);
  const [done, setDone] = useState(null);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('all');
  const [status, setStatus] = useState('open');
  const query = q.trim().toLowerCase();
  const cycleOpen = state.cycleClosed !== true;
  const deactivatedCount = state.users.filter((u) => u.status === 'deactivated').length;
  // Figma A1 / A2: search, role and status filters. "Active and restricted" hides deactivated accounts.
  const users = state.users.filter((u) => (!query || u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query))
    && (role === 'all' || u.role === role)
    && (status === 'deactivated' ? u.status === 'deactivated' : u.status !== 'deactivated'));

  function apply(reason) {
    const { u, step } = confirm;
    actions.setUserStatus(u.id, step === 'deactivated' ? 'deactivated' : 'active', reason);
    setDone({ title: STATUS_STEP[step].done, text: STATUS_STEP[step].doneBody(u.name) });
    setConfirm(null);
  }

  function save(f, setErrs) {
    const r = form.user ? actions.updateUser(form.user.id, f) : actions.createUser(f);
    if (!r.ok) return setErrs({ email: r.error });
    setDone(form.user
      ? { title: 'Account updated', text: `${r.name}'s account was updated. The change is recorded in the security log.` }
      : { title: 'Account created', text: 'A one-time activation link was sent. The change is recorded in the security log.' });
    setForm(null);
  }
  return (
    <>
      <div className="page-head">
        <p className="muted">Create, update, deactivate and reactivate accounts.</p>
        <div className="page-actions"><Button onClick={() => setForm({})}>Create account</Button></div>
      </div>
      {cycleOpen && <Banner tone="info" title="A promotion cycle is in progress.">Accounts can't be deactivated until it closes.</Banner>}
      <div className="filters">
        <Input aria-label="Search by name or email" placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} options={[{ value: 'all', label: 'All roles' }, ...Object.entries(ROLE).map(([value, label]) => ({ value, label }))]} />
        <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} options={[{ value: 'open', label: 'Active and restricted' }, { value: 'deactivated', label: `Deactivated (${deactivatedCount})` }]} />
      </div>
      {users.length === 0 && <Empty title="No accounts found">Try another name, role or status.</Empty>}
      <div className="list">
        {users.map((u) => {
          const [tone, text] = STATUS[u.status] || STATUS.active;
          return (
            <div className="item" key={u.id}>
              <div className="item-main">
                <strong>{u.name}</strong>
                <span className="small muted">{u.email} · {ROLE[u.role]}</span>
                {u.status === 'deactivated' && <span className="small muted">Deactivated {u.deactivatedAt} by {u.deactivatedBy}{u.deactivatedReason ? ` · Reason: ${u.deactivatedReason}` : ''}</span>}
              </div>
              <Badge tone={tone}>{text}</Badge>
              {u.role !== 'admin' && (
                <span className="row">
                  {u.status !== 'deactivated' && <Button size="sm" variant="secondary" onClick={() => setForm({ user: u })}>Edit</Button>}
                  {u.status === 'restricted' && <Button size="sm" onClick={() => setConfirm({ u, step: 'lift' })}>Lift restriction</Button>}
                  {u.status === 'deactivated' && <Button size="sm" onClick={() => setConfirm({ u, step: 'active' })}>Reactivate</Button>}
                  {u.status !== 'deactivated' && <Button size="sm" variant="secondary" disabled={cycleOpen} title={cycleOpen ? "Accounts can't be deactivated while a promotion cycle is in progress." : undefined} onClick={() => setConfirm({ u, step: 'deactivated' })}>Deactivate</Button>}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {form && <UserForm user={form.user} onSave={save} onClose={() => setForm(null)} />}
      {confirm && <StatusConfirm step={confirm.step} user={confirm.u} onCancel={() => setConfirm(null)} onConfirm={apply} />}
      {done && <Notice title={done.title} label="Done" onClose={() => setDone(null)}>{done.text}</Notice>}
    </>
  );
}