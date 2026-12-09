import { useEffect, useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useSession, useStore } from '../store.jsx';
import { Button, Confirm } from './ui.jsx';
import { Icon, MENU_ICONS } from './icons.jsx';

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
    ['/applicant', 'Dashboard', true],
    ['/applicant/journey', 'My Promotion Journey'],
    ['/applicant/credentials', 'Rank Credentials'],
    ['/applicant/status', 'Application Status'],
    ['/applicant/feedback', 'Feedback & Corrections'],
    ['/applicant/revisions', 'Final Revisions'],
    ['/applicant/outcome', 'Outcome & Notices'],
  ],
  evaluator: [
    ['/evaluator', 'Assigned Applicants', true],
    ['/evaluator/coa-cfp', 'Evaluate COA & CFP'],
    ['/evaluator/credentials', 'Evaluate Credentials'],
    ['/evaluator/outcome', 'Points & Outcome'],
    ['/evaluator/summary', 'Summary & Export'],
    ['/evaluator/archive', 'Records Archive'],
  ],
  hrmd: [
    ['/hrmd', 'Dashboard', true],
    ['/hrmd/cycle', 'Promotion Cycle'],
    ['/hrmd/applicants', 'Applicants'],
    ['/hrmd/assign', 'Assign Evaluators'],
    ['/hrmd/monitor', 'Monitor Applications'],
    ['/hrmd/deliberation', 'Deliberation Outcome'],
    ['/hrmd/bor', 'BOR Resolution'],
    ['/hrmd/summary', 'Evaluation Summary'],
    ['/hrmd/activity', 'Activity Log'],
    ['/hrmd/archive', 'Records Archive'],
  ],
  admin: [
    ['/admin', 'Manage User Accounts', true],
    ['/admin/setup', 'Rank & Points Setup'],
    ['/admin/security', 'Security Log'],
  ],
};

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
  const loc = useLocation();
  const nav = useNavigate();
  const { state } = useStore();
  const unread = user.role === 'applicant' ? (state.notifications[user.applicantId] || []).filter((n) => !n.read).length : 0;

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  const menu = MENUS[user.role];
  return (
    <div className="app">
      <header className="topbar">
        <button type="button" className="icon-btn menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div className="brand">
          <span className="logo">C</span>
          <span className="brand-name">CAPPIS</span>
        </div>
        <div className="topbar-user">
          {user.role === 'applicant' && (
            <button type="button" className="icon-btn" aria-label={`Notifications, ${unread} unread`} onClick={() => nav('/applicant/notifications')}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8M13.7 20a2 2 0 01-3.4 0" />
              </svg>
              {unread > 0 && <span className="dot">{unread}</span>}
            </button>
          )}
          <div className="who">
            <strong>{user.name}</strong>
            <span>{ROLE_LABEL[user.role]}</span>
          </div>
        </div>
      </header>

      {open && <div className="drawer-scrim" onClick={() => setOpen(false)} />}
      <nav className={`sidebar${open ? ' open' : ''}`} aria-label="Main menu">
        <div className="sidebar-head">
          <div className="brand">
            <span className="logo">C</span>
            <span className="brand-name">CAPPIS</span>
          </div>
          <button type="button" className="icon-btn close-btn" aria-label="Close menu" onClick={() => setOpen(false)}>
            <Icon name="x" size={22} className="" />
          </button>
        </div>
        <p className="sidebar-role">{ROLE_LABEL[user.role]}</p>
        <ul>
          {menu.map(([to, label, end]) => (
            <li key={to}>
              <NavLink to={to} end={!!end} className={({ isActive }) => (isActive ? 'active' : '')}>
                <Icon name={MENU_ICONS[to]} />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
        <ul className="sidebar-foot">
          <li>
            <NavLink to="/account/password" className={({ isActive }) => (isActive ? 'active' : '')}>
              <Icon name={MENU_ICONS['/account/password']} />
              <span>Change Password</span>
            </NavLink>
          </li>
          <li>
            <button type="button" className="logout" onClick={() => setConfirmOut(true)}>
              <Icon name="log-out" />
              <span>Log out</span>
            </button>
          </li>
        </ul>
      </nav>

      <main className="main" id="main">
        <div className="main-inner">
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
