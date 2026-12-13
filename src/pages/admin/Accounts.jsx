import { useState } from 'react';
import { useStore } from '../../store.jsx';
import { Badge, Button, Confirm, Empty, Input, Modal, Notice, Select, Textarea } from '../../components/ui.jsx';
import { isEmail } from '../../lib/format.js';

const ROLE = { admin: 'System Admin', hrmd: 'HRMD', evaluator: 'CAPP Evaluator', applicant: 'Faculty Applicant' };
const STATUS = { active: ['green', 'Active'], restricted: ['red', 'Restricted'], deactivated: ['gray', 'Deactivated'] };
const STAFF_ROLES = [{ value: 'evaluator', label: 'CAPP Evaluator' }, { value: 'hrmd', label: 'HRMD' }];

// Figma A6/A7 → A6.1/A7.1: the form, then a confirm step before saving.
function UserForm({ user, onSave, onClose }) {
  const editing = !!user;
  const [f, setF] = useState({ name: user?.name || '', email: user?.email || '', role: user?.role || 'evaluator' });
  const [errs, setErrs] = useState({});
  const [confirming, setConfirming] = useState(false);
  const roleOptions = editing && user.role === 'applicant' ? [{ value: 'applicant', label: 'Faculty Applicant' }] : editing ? STAFF_ROLES : [...STAFF_ROLES, { value: 'applicant', label: 'Faculty Applicant (exception)' }];
  function submit() {
    const er = {};
    if (!f.name.trim()) er.name = 'Enter the full name.';
    if (!isEmail(f.email)) er.email = 'Enter a valid email address.';
    setErrs(er);
    if (!Object.keys(er).length) setConfirming(true);
  }
  if (confirming) {
    return (
      <Confirm title={editing ? `Save changes to ${user.name}?` : 'Create this account?'} confirmLabel={editing ? 'Save changes' : 'Create'} onCancel={() => setConfirming(false)} onConfirm={() => { setConfirming(false); onSave(f, setErrs); }}>
        Please confirm to continue.
      </Confirm>
    );
  }
  return (
    <Modal title={editing ? 'Edit account' : 'Create account'} onClose={onClose} actions={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>{editing ? 'Save changes' : 'Create account'}</Button></>}>
      <div className="form">
        <Input label="Full name" value={f.name} error={errs.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Input label="Email" type="email" value={f.email} error={errs.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Select label="Role" value={f.role} error={errs.role} disabled={editing && user.role === 'applicant'} options={roleOptions} onChange={(e) => setF({ ...f, role: e.target.value })} />
        {!editing && <p className="small muted">The user gets a one-time activation link by email and sets a new password at first log-in. Applicant accounts are an exception: the applicant must already be recorded by HRMD.</p>}
      </div>
    </Modal>
  );
}

// Figma A3/A4/A5: confirm with a required reason. A3.1/A4.1/A5.1: the result.
const STATUS_STEP = {
  deactivated: {
    title: 'Deactivate this account?', button: 'Deactivate account', ph: 'e.g. Left the institution',
    body: (n) => `${n} will no longer be able to sign in. The account and its records are kept. You can reactivate it later.`,
    done: 'Account deactivated', doneBody: (n) => `${n} can no longer sign in. The change is recorded in the security log.`,
  },
  active: {
    title: 'Reactivate this account?', button: 'Reactivate account', ph: 'e.g. Rejoined the panel',
    body: (n) => `${n} can sign in again. Their role and history are kept.`,
    done: 'Account reactivated', doneBody: (n) => `${n} can sign in again. The change is recorded in the security log.`,
  },
  lift: {
    title: 'Lift this restriction?', button: 'Lift restriction', ph: 'e.g. Confirmed with the user',
    body: (n) => `${n} was restricted automatically after repeated failed sign-ins. Lifting it lets them try again right away, and the failed-attempt count starts over.`,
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
      <p>{s.body(user.name)}</p>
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
  // Figma A1/A2: search, role and status filters. "Active and restricted" hides deactivated accounts.
  const users = state.users.filter((u) => (!query || u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query))
    && (role === 'all' || u.role === role)
    && (status === 'all' || (status === 'open' ? u.status !== 'deactivated' : u.status === status)));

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
      : { title: 'Account created', text: `${r.name} was added as ${ROLE[f.role]}. A one-time activation link was sent to ${f.email.trim()}. The change is recorded in the security log.` });
    setForm(null);
  }
  return (
    <>
      <div className="page-head">
        <p className="muted">Create, update, deactivate and reactivate accounts. Sign-in is by password only.</p>
        <div className="page-actions"><Button onClick={() => setForm({})}>Create account</Button></div>
      </div>
      <div className="filters">
        <Input aria-label="Search by name or email" placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} options={[{ value: 'all', label: 'All roles' }, ...Object.entries(ROLE).map(([value, label]) => ({ value, label }))]} />
        <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} options={[{ value: 'open', label: 'Active and restricted' }, { value: 'all', label: 'All statuses' }, { value: 'active', label: 'Active' }, { value: 'restricted', label: 'Restricted' }, { value: 'deactivated', label: 'Deactivated' }]} />
      </div>
      {users.length === 0 && <Empty title="No accounts found">Try another name, role or status.</Empty>}
      <div className="list">
        {users.map((u) => {
          const [tone, text] = STATUS[u.status] || STATUS.active;
          return (
            <div className="item" key={u.id}>
              <div className="item-main"><strong>{u.name}</strong><span className="small muted">{u.email} · {ROLE[u.role]}</span></div>
              <Badge tone={tone}>{text}</Badge>
              {u.role !== 'admin' && (
                <span className="row">
                  <Button size="sm" variant="secondary" onClick={() => setForm({ user: u })}>Edit</Button>
                  {u.status === 'restricted' && <Button size="sm" onClick={() => setConfirm({ u, step: 'lift' })}>Lift restriction</Button>}
                  {u.status === 'deactivated' && <Button size="sm" onClick={() => setConfirm({ u, step: 'active' })}>Reactivate</Button>}
                  {u.status !== 'deactivated' && <Button size="sm" variant="secondary" onClick={() => setConfirm({ u, step: 'deactivated' })}>Deactivate</Button>}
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