import { useEffect, useRef, useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useSession, useStore } from '../store.jsx';
import { Button, Confirm } from './ui.jsx';
import { Icon, MENU_ICONS } from './icons.jsx';
import { activeApplicants } from '../data/mock.js';

export const HOME = {
  applicant: '/applicant',
  evaluator: '/evaluator',
  hrmd: '/hrmd',
  admin: '/admin',
};

const ROLE_LABEL = {
  applicant: 'Faculty Applicant',
  evaluator: 'CAPP Evaluator',
  hrmd: 'HRMD',
  admin: 'System Admin',
};

const MENUS = {
  applicant: [
    ['/applicant', 'Dashboard', true, ['/applicant/notifications']],
    ['/applicant/journey', 'My Promotion Journey', false, ['/applicant/credentials', '/applicant/coa', '/applicant/cfp', '/applicant/cycle', '/applicant/orientation', '/applicant/ranks']],
    ['/applicant/status', 'Application Status'],
    ['/applicant/feedback', 'Corrections', false, ['/applicant/revisions']],
    ['/applicant/outcome', 'Outcome'],
    ['/applicant/history', 'Credential History'],
  ],
  evaluator: [
    ['/evaluator', 'Dashboard', true],
    ['/evaluator/assigned', 'Assigned Applicants', false, ['/evaluator/applicant/']],
    ['/evaluator/coa-cfp', 'Evaluate COA & CFP'],
    ['/evaluator/credentials', 'Evaluate Credentials'],
    ['/evaluator/outcome', 'Points & Outcome'],
    ['/evaluator/summary', 'Summary & Export'],
    ['/evaluator/archive', 'Records Archive'],
  ],
  // Figma HRMD menu: 7 items. Deliberation, Summary and BOR Decision are tabs inside Outcomes.
  hrmd: [
    ['/hrmd', 'Dashboard', true],
    ['/hrmd/cycle', 'Promotion Cycle'],
    ['/hrmd/applicants', 'Applicants', false, ['/hrmd/monitor']],
    ['/hrmd/assign', 'Assign Evaluators'],
    ['/hrmd/outcomes', 'Outcomes'],
    ['/hrmd/activity', 'Activity Log'],
    ['/hrmd/archive', 'Records Archive'],
  ],
  admin: [
    ['/admin', 'Manage User Accounts', true],
    ['/admin/setup', 'Rank & Points Setup'],
    ['/admin/security', 'Security Log'],
  ],
};

const APPLICANT_TITLES = { '/applicant/coa': 'COA', '/applicant/cfp': 'CFP requirements', '/applicant/credentials': 'Credentials' };

export function RequireRole({ role }) {
  const { user } = useSession();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={HOME[user.role]} replace />;
  return <Shell user={user} />;
}

function Shell({ user }) {
  const { actions } = useStore();
  const [open, setOpen] = useState(false);
  const [confirmOut, setConfirmOut] = useState(false);
  const [acct, setAcct] = useState(false);
  const acctRef = useRef(null);
  const loc = useLocation();
  const nav = useNavigate();
  const { state } = useStore();
  // Figma HRMD menu: count of applicants waiting for a deliberation outcome.
  const waiting = user.role === 'hrmd' ? activeApplicants(state).filter((a) => a.progress === 4 && state.evaluations[a.id]?.confirmed).length : 0;
  const unread = user.role === 'applicant' ? (state.notifications[user.applicantId] || []).filter((n) => !n.read).length : 0;

  useEffect(() => {
    setOpen(false);
    setAcct(false);
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  useEffect(() => {
    if (!acct) return undefined;
    const onClick = (e) => { if (!acctRef.current?.contains(e.target)) setAcct(false); };
    const onKey = (e) => { if (e.key === 'Escape') setAcct(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onClick); document.removeEventListener('keydown', onKey); };
  }, [acct]);

  const initials = user.name.split(/\s+/).map((w) => w[0]).join('').replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase();

  const menu = MENUS[user.role];
  const current = menu.find(([to, , end, also = []]) => to !== '#' && ( (end ? loc.pathname === to : loc.pathname.startsWith(to)) || also.some((x) => loc.pathname.startsWith(x))));
  // Figma: the HRMD top bar has no title; applicant pages are named after the page (e.g. COA, CFP requirements).
  const title = user.role !== 'hrmd' && (Object.entries(APPLICANT_TITLES).find(([p]) => loc.pathname.startsWith(p))?.[1] || current?.[1]);
  return (
    <div className="app">
      <header className={`topbar${user.role !== 'hrmd' ? ' topbar-light' : ''}`}>
        <button type="button" className="icon-btn menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div className="brand">
          <span className="logo">C</span>
          <span className="brand-name">CAPPIS</span>
        </div>
        {title && <span className="topbar-title">{title}</span>}
        <div className="topbar-user">
          {user.role === 'applicant' && (
            <button type="button" className="icon-btn" aria-label={`Notifications, ${unread} unread`} onClick={() => nav('/applicant/notifications')}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8M13.7 20a2 2 0 01-3.4 0" />
              </svg>
              {unread > 0 && <span className="dot">{unread}</span>}
            </button>
          )}
          <div className="acct" ref={acctRef}>
            <button type="button" className="acct-btn" aria-haspopup="menu" aria-expanded={acct} onClick={() => setAcct(!acct)}>
              <span className="avatar">{initials}</span>
              <span className="who">
                <strong>{user.name}</strong>
                <span>{ROLE_LABEL[user.role]}</span>
              </span>
              <Icon name="chevron-down" size={16} className="" />
            </button>
            {acct && (
              <div className="acct-menu" role="menu">
                <div className="acct-head">
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                  <span>{ROLE_LABEL[user.role]}</span>
                </div>
                <button type="button" role="menuitem" onClick={() => { setAcct(false); nav('/account/password'); }}>
                  <Icon name="key" size={18} className="" />
                  <span>Change password</span>
                </button>
                <button type="button" role="menuitem" className="acct-out" onClick={() => { setAcct(false); setConfirmOut(true); }}>
                  <Icon name="log-out" size={18} className="" />
                  <span>Log out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {open && <div className="drawer-scrim" onClick={() => setOpen(false)} />}
      <nav className={`sidebar${open ? ' open' : ''}`} aria-label="Main menu">
        <div className="sidebar-head">
          <div className="brand">
            <span className="logo">C</span>
            <span className="brand-name">CAPPIS<small>{ROLE_LABEL[user.role]}</small></span>
          </div>
          <button type="button" className="icon-btn close-btn" aria-label="Close menu" onClick={() => setOpen(false)}>
            <Icon name="x" size={22} className="" />
          </button>
        </div>
        <ul>
          {menu.map(([to, label, end, also = []], i) => (to === '#' ? (
            <li key={`s-${label}-${i}`} className="menu-section" aria-hidden="true">{label}</li>
          ) : (
            <li key={to}>
              <NavLink to={to} end={!!end} className={({ isActive }) => (isActive || also.some((p) => loc.pathname.startsWith(p)) ? 'active' : '')}>
                <Icon name={MENU_ICONS[to]} />
                <span>{label}</span>
                {to === '/hrmd/outcomes' && waiting > 0 && <span className="menu-count" aria-label={`${waiting} waiting`}>{waiting}</span>}
              </NavLink>
            </li>
          )))}
        </ul>
      </nav>

      <main className="main" id="main">
        <div className={`main-inner${user.role === 'admin' || user.role === 'evaluator' ? ' main-wide' : ''}`}>
          <Outlet />
        </div>
      </main>

      {confirmOut && (
        <Confirm
          title="Log out?"
          confirmLabel="Log out"
          onCancel={() => setConfirmOut(false)}
          onConfirm={() => {
            setConfirmOut(false);
            actions.logout();
            nav('/login', { replace: true });
          }}
        >
          You will need to log in again.
        </Confirm>
      )}
    </div>
  );
}

export function PasswordRoute() {
  const { user } = useSession();
  if (!user) return <Navigate to="/login" replace />;
  return <Shell user={user} />;
}

export { Button };