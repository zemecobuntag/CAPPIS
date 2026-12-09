import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { isEmail, useSession, useStore } from '../store.jsx';
import { Banner, Button, Card, Input, Notice, PageHeader, Select } from '../components/ui.jsx';
import { HOME } from '../components/Shell.jsx';
import { RANK_NAMES } from '../lib/points.js';

function AuthLayout({ children }) {
  return (
    <div className="auth-split">
      <aside className="auth-hero">
        <span className="logo">C</span>
        <span className="pill">MSU Naawan</span>
        <h2>Campus Academic Promotion Panel Information System</h2>
        <p>Submit, evaluate and track faculty promotion requirements in one place, from the first COA to the BOR resolution.</p>
      </aside>
      <div className="auth-form">{children}</div>
    </div>
  );
}

export function Login() {
  const { user } = useSession();
  const { actions } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [errs, setErrs] = useState({});
  const [fail, setFail] = useState(null);
  if (user) return <Navigate to={HOME[user.role]} replace />;

  function submit(e) {
    e.preventDefault();
    const er = {};
    if (!f.email.trim()) er.email = 'Enter your email.';
    else if (!isEmail(f.email)) er.email = 'Enter a valid email address.';
    if (!f.password) er.password = 'Enter your password.';
    setErrs(er);
    setFail(null);
    if (Object.keys(er).length) return;
    const r = actions.login(f.email, f.password);
    if (r.ok) nav(HOME[r.user.role], { replace: true });
    else setFail(r);
  }

  return (
    <AuthLayout>
      <div className="auth-card">
        <div>
          <h1>Log in</h1>
          <p className="muted">Use your registered email and password.</p>
        </div>
        {fail && (
          <Banner tone="error" title={fail.restricted ? 'Account restricted' : 'Could not log in'}>
            {fail.error}
          </Banner>
        )}
        <form className="form" onSubmit={submit} noValidate>
          <Input label="Email" type="email" autoComplete="username" placeholder="name@msunaawan.edu.ph" value={f.email} error={errs.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <Input label="Password" type="password" autoComplete="current-password" value={f.password} error={errs.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          <Button type="submit">Log in</Button>
        </form>
        <div className="auth-links">
          <Link to="/forgot-password">Forgot password?</Link>
          <span>
            New user? <Link to="/register">Register an account</Link>
          </span>
        </div>
      </div>
    </AuthLayout>
  );
}

export function Register() {
  const { actions } = useStore();
  const nav = useNavigate();
  const empty = { firstName: '', lastName: '', employeeId: '', college: '', email: '', rank: 'Assistant Professor', password: '', confirm: '' };
  const [f, setF] = useState(empty);
  const [errs, setErrs] = useState({});
  const [serverErr, setServerErr] = useState('');
  const [done, setDone] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const er = {};
    if (!f.firstName.trim()) er.firstName = 'Enter your first name.';
    if (!f.lastName.trim()) er.lastName = 'Enter your last name.';
    if (!f.employeeId.trim()) er.employeeId = 'Enter your employee ID.';
    if (!f.college.trim()) er.college = 'Enter your department or college.';
    if (!isEmail(f.email)) er.email = 'Enter a valid email address.';
    if (f.password.length < 8) er.password = 'Use at least 8 characters.';
    if (f.confirm !== f.password) er.confirm = 'Passwords do not match.';
    setErrs(er);
    setServerErr('');
    if (Object.keys(er).length) return;
    const r = actions.register(f);
    if (r.ok) setDone(true);
    else setServerErr(r.error);
  }

  return (
    <AuthLayout>
      <div className="auth-card" style={{ maxWidth: 560 }}>
        <div>
          <h1>Register as faculty applicant</h1>
          <p className="muted">HR records you as an applicant for the promotion cycle.</p>
          <p className="muted small">For faculty applicants. Staff accounts are created by the System Administrator.</p>
        </div>
        {serverErr && <Banner tone="error" title="Could not register">{serverErr}</Banner>}
        <form className="form" onSubmit={submit} noValidate>
          <div className="form-grid">
            <Input label="First name" value={f.firstName} error={errs.firstName} onChange={set('firstName')} />
            <Input label="Last name" value={f.lastName} error={errs.lastName} onChange={set('lastName')} />
            <Input label="Employee ID" value={f.employeeId} error={errs.employeeId} onChange={set('employeeId')} />
            <Input label="Department / College" value={f.college} error={errs.college} onChange={set('college')} />
            <Input label="Email" type="email" placeholder="name@msunaawan.edu.ph" value={f.email} error={errs.email} onChange={set('email')} />
            <Select label="Current rank" options={RANK_NAMES} value={f.rank} onChange={set('rank')} />
            <Input label="Password" type="password" autoComplete="new-password" hint="At least 8 characters." value={f.password} error={errs.password} onChange={set('password')} />
            <Input label="Confirm password" type="password" autoComplete="new-password" value={f.confirm} error={errs.confirm} onChange={set('confirm')} />
          </div>
          <Button type="submit">Create account</Button>
        </form>
        <div className="auth-links">
          <span>
            Already registered? <Link to="/login">Log in</Link>
          </span>
        </div>
      </div>
      {done && (
        <Notice title="Account created" label="Go to log in" onClose={() => nav('/login')}>
          Your account is ready. Log in with your email and password.
        </Notice>
      )}
    </AuthLayout>
  );
}

export function Forgot() {
  const { actions } = useStore();
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);

  function submit(e) {
    e.preventDefault();
    if (!isEmail(email)) return setErr('Enter a valid email address.');
    setErr('');
    actions.resetPassword(email);
    setSent(true);
  }
  return (
    <AuthLayout>
      <div className="auth-card">
        <div>
          <h1>Forgot password</h1>
          <p className="muted">Enter your registered email. We will send a link to reset your password.</p>
        </div>
        <form className="form" onSubmit={submit} noValidate>
          <Input label="Email" type="email" placeholder="name@msunaawan.edu.ph" value={email} error={err} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit">Send reset link</Button>
        </form>
        <div className="auth-links">
          <Link to="/login">Back to log in</Link>
        </div>
      </div>
      {sent && (
        <Notice title="Reset link sent" label="Close" onClose={() => setSent(false)}>
          Check your email for the password reset link.
          <p className="small">
            Demo: no email is sent. <Link to={`/reset-password?email=${encodeURIComponent(email)}`}>Open the reset page</Link>.
          </p>
        </Notice>
      )}
    </AuthLayout>
  );
}

export function Reset() {
  const { actions } = useStore();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [f, setF] = useState({ email: params.get('email') || '', password: '', confirm: '' });
  const [errs, setErrs] = useState({});
  const [done, setDone] = useState(false);

  function submit(e) {
    e.preventDefault();
    const er = {};
    if (!isEmail(f.email)) er.email = 'Enter the email you registered with.';
    if (f.password.length < 8) er.password = 'Use at least 8 characters.';
    if (f.confirm !== f.password) er.confirm = 'Passwords do not match.';
    setErrs(er);
    if (Object.keys(er).length) return;
    actions.setNewPassword(f.email, f.password);
    setDone(true);
  }
  return (
    <AuthLayout>
      <div className="auth-card">
        <div>
          <h1>Set a new password</h1>
          <p className="muted">Choose a password you have not used before. The old password stops working after you save.</p>
        </div>
        <form className="form" onSubmit={submit} noValidate>
          <Input label="Email" type="email" value={f.email} error={errs.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <Input label="New password" type="password" autoComplete="new-password" value={f.password} error={errs.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          <Input label="Confirm new password" type="password" autoComplete="new-password" value={f.confirm} error={errs.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />
          <Button type="submit">Save password</Button>
        </form>
      </div>
      {done && (
        <Notice title="Password updated" label="Go to log in" onClose={() => nav('/login')}>
          Your new password is saved. Log in to continue.
        </Notice>
      )}
    </AuthLayout>
  );
}

export function ChangePassword() {
  const { user } = useSession();
  const { actions } = useStore();
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const [errs, setErrs] = useState({});
  const [ok, setOk] = useState(false);

  function submit(e) {
    e.preventDefault();
    const er = {};
    if (!f.current) er.current = 'Enter your current password.';
    if (f.next.length < 8) er.next = 'Use at least 8 characters.';
    else if (f.next === f.current) er.next = 'Choose a password you have not used before.';
    if (f.confirm !== f.next) er.confirm = 'Passwords do not match.';
    if (!Object.keys(er).length) {
      const r = actions.changePassword(user.id, f.current, f.next);
      if (!r.ok) er.current = r.error;
    }
    setErrs(er);
    if (Object.keys(er).length) return setOk(false);
    setOk(true);
    setF({ current: '', next: '', confirm: '' });
  }
  return (
    <>
      <PageHeader title="Change password" sub="The old password stops working after you save." />
      <Card>
        {ok && <Banner tone="success" title="Password changed">Use your new password the next time you log in.</Banner>}
        <form className="form" onSubmit={submit} noValidate style={{ maxWidth: 440 }}>
          <Input label="Current password" type="password" autoComplete="current-password" value={f.current} error={errs.current} onChange={(e) => setF({ ...f, current: e.target.value })} />
          <Input label="New password" type="password" autoComplete="new-password" hint="At least 8 characters." value={f.next} error={errs.next} onChange={(e) => setF({ ...f, next: e.target.value })} />
          <Input label="Confirm new password" type="password" autoComplete="new-password" value={f.confirm} error={errs.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />
          <Button type="submit">Save password</Button>
        </form>
      </Card>
    </>
  );
}
