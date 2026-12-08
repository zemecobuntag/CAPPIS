import { useState } from 'react';
import { useStore } from '../../store.jsx';
import { Badge, Banner, Button, Confirm, Input, Modal, PageHeader, Select } from '../../components/ui.jsx';
import { isEmail } from '../../lib/format.js';

const ROLE = { admin: 'System Admin', hrmd: 'HRMD', evaluator: 'CAPP Evaluator', applicant: 'Faculty Applicant' };
const STATUS = { active: ['green', 'Active'], blocked: ['red', 'Blocked'], deactivated: ['gray', 'Deactivated'] };
const STAFF_ROLES = [{ value: 'evaluator', label: 'CAPP Evaluator' }, { value: 'hrmd', label: 'HRMD' }];

function UserForm({ user, onSave, onClose }) {
  const editing = !!user;
  const [f, setF] = useState({ name: user?.name || '', email: user?.email || '', role: user?.role || 'evaluator' });
  const [errs, setErrs] = useState({});
  const roleOptions = editing && user.role === 'applicant' ? [{ value: 'applicant', label: 'Faculty Applicant' }] : editing ? STAFF_ROLES : [...STAFF_ROLES, { value: 'applicant', label: 'Faculty Applicant (exception)' }];
  function submit() {
    const er = {};
    if (!f.name.trim()) er.name = 'Enter the full name.';
    if (!isEmail(f.email)) er.email = 'Enter a valid email address.';
    setErrs(er);
    if (!Object.keys(er).length) onSave(f, setErrs);
  }
  return (
    <Modal title={editing ? 'Edit account' : 'Create account'} onClose={onClose} actions={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>{editing ? 'Save changes' : 'Create account'}</Button></>}>
      <div className="form">
        <Input label="Full name" value={f.name} error={errs.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Input label="Email" type="email" value={f.email} error={errs.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Select label="Role" value={f.role} error={errs.role} disabled={editing && user.role === 'applicant'} options={roleOptions} onChange={(e) => setF({ ...f, role: e.target.value })} />
        {!editing && <p className="small muted">The account gets a temporary password. Applicant accounts are an exception: the applicant must already be recorded by HRMD.</p>}
      </div>
    </Modal>
  );
}

export function Accounts() {
  const { state, actions } = useStore();
  const [confirm, setConfirm] = useState(null);
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState('');
  const TITLES = { active: ['Reactivate account?', 'Reactivate', (n) => `${n} can log in again.`], blocked: ['Block account?', 'Block', (n) => `${n} cannot log in until you reactivate the account.`], deactivated: ['Deactivate account?', 'Deactivate', (n) => `${n} cannot log in. Their records are kept.`] };
  function save(f, setErrs) {
    const r = form.user ? actions.updateUser(form.user.id, f) : actions.createUser(f);
    if (!r.ok) return setErrs({ email: r.error });
    setMsg(form.user ? `${r.name}'s account was updated.` : `Account created for ${r.name}. Temporary password: ${r.temp}. They should change it after the first log-in.`);
    setForm(null);
  }
  return (
    <>
      <PageHeader title="Accounts" sub="Sign-in is by password only." actions={<><Button onClick={() => setForm({})}>Create account</Button><Button variant="secondary" onClick={() => setConfirm({ reset: true })}>Reset demo data</Button></>} />
      {msg && <Banner tone="success">{msg}</Banner>}
      <div className="list">
        {state.users.map((u) => {
          const [tone, text] = STATUS[u.status] || STATUS.active;
          return (
            <div className="item" key={u.id}>
              <div className="item-main"><strong>{u.name}</strong><span className="small muted">{u.email}</span><span className="small muted">{ROLE[u.role]}</span></div>
              <Badge tone={tone}>{text}</Badge>
              {u.role !== 'admin' && (
                <span className="row">
                  <Button size="sm" variant="secondary" onClick={() => setForm({ user: u })}>Edit</Button>
                  {u.status !== 'active' && <Button size="sm" onClick={() => setConfirm({ u, to: 'active' })}>Reactivate</Button>}
                  {u.status === 'active' && <Button size="sm" variant="secondary" onClick={() => setConfirm({ u, to: 'blocked' })}>Block</Button>}
                  {u.status !== 'deactivated' && <Button size="sm" variant="secondary" onClick={() => setConfirm({ u, to: 'deactivated' })}>Deactivate</Button>}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {form && <UserForm user={form.user} onSave={save} onClose={() => setForm(null)} />}
      {confirm && confirm.reset && (
        <Confirm title="Reset demo data?" confirmLabel="Reset" onCancel={() => setConfirm(null)} onConfirm={() => { actions.resetDemo(); setConfirm(null); }}>
          All changes made in this demo are removed and you are logged out.
        </Confirm>
      )}
      {confirm && confirm.u && (
        <Confirm title={TITLES[confirm.to][0]} confirmLabel={TITLES[confirm.to][1]} onCancel={() => setConfirm(null)} onConfirm={() => { actions.setUserStatus(confirm.u.id, confirm.to); setMsg(`${confirm.u.name} was ${{ active: 'reactivated', blocked: 'blocked', deactivated: 'deactivated' }[confirm.to]}.`); setConfirm(null); }}>
          {TITLES[confirm.to][2](confirm.u.name)}
        </Confirm>
      )}
    </>
  );
}
