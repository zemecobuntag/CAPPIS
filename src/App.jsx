import { Navigate, Route, Routes, Link, useParams } from 'react-router-dom';
import { useSession } from './store.jsx';
import { HOME, PasswordRoute, RequireRole } from './components/Shell.jsx';
import { Login, Register, Forgot, Reset, ChangePassword } from './pages/Auth.jsx';
import * as A from './pages/applicant/index.jsx';
import * as E from './pages/evaluator/index.jsx';
import * as H from './pages/hrmd/index.jsx';
import * as AD from './pages/admin/index.jsx';
import * as AR from './pages/archive/Archive.jsx';

function Root() {
  const { user } = useSession();
  return <Navigate to={user ? HOME[user.role] : '/login'} replace />;
}

// Screen CFP was folded into Evaluate COA & CFP; keep old links working.
function CfpRedirect() {
  const { id } = useParams();
  return <Navigate to={`/evaluator/coa-cfp/${id}`} replace />;
}

function NotFound() {
  const { user } = useSession();
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1>Page not found</h1>
        <p className="muted">This page does not exist or was moved.</p>
        <Link className="btn btn-primary" to={user ? HOME[user.role] : '/login'}>
          {user ? 'Back to your dashboard' : 'Go to log in'}
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Root />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<Forgot />} />
      <Route path="/reset-password" element={<Reset />} />

      <Route element={<PasswordRoute />}>
        <Route path="/account/password" element={<ChangePassword />} />
      </Route>

      <Route path="/applicant" element={<RequireRole role="applicant" />}>
        <Route index element={<A.Dashboard />} />
        <Route path="journey" element={<A.Journey />} />
        <Route path="cycle" element={<A.CycleInfo />} />
        <Route path="orientation" element={<A.Orientation />} />
        <Route path="ranks" element={<A.Ranks />} />
        <Route path="coa" element={<A.Coa />} />
        <Route path="cfp" element={<A.Cfp />} />
        <Route path="credentials" element={<A.Credentials />} />
        <Route path="credentials/add/:criterion" element={<A.AddCredential />} />
        <Route path="credentials/reuse" element={<A.Reuse />} />
        <Route path="history" element={<A.CredentialHistory />} />
        <Route path="status" element={<A.Status />} />
        <Route path="feedback" element={<A.Feedback />} />
        <Route path="revisions" element={<A.Revisions />} />
        <Route path="outcome" element={<A.Outcome />} />
        <Route path="notifications" element={<A.Notifications />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/evaluator" element={<RequireRole role="evaluator" />}>
        <Route index element={<E.Dashboard />} />
        <Route path="assigned" element={<E.Assigned />} />
        <Route path="applicant/:id" element={<E.Record />} />
        <Route path="cfp" element={<Navigate to="/evaluator/coa-cfp" replace />} />
        <Route path="cfp/:id" element={<CfpRedirect />} />
        <Route path="coa-cfp" element={<E.Pick to="coa-cfp" title="Evaluate COA & CFP" />} />
        <Route path="coa-cfp/:id" element={<E.EvalDocs mode="coa-cfp" />} />
        <Route path="credentials" element={<E.Pick to="credentials" title="Evaluate Credentials" />} />
        <Route path="credentials/:id" element={<E.EvalDocs mode="credentials" />} />
        <Route path="outcome" element={<E.Pick to="outcome" title="Points & Outcome" filter={(a) => a.progress >= 3} />} />
        <Route path="outcome/:id" element={<E.Outcome />} />
        <Route path="summary" element={<E.Summary />} />
        <Route path="archive" element={<AR.Years />} />
        <Route path="archive/record/:id" element={<AR.RecordView />} />
        <Route path="archive/:year" element={<AR.Quarters />} />
        <Route path="archive/:year/:quarter" element={<AR.Applicants />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/hrmd" element={<RequireRole role="hrmd" />}>
        <Route index element={<H.Dashboard />} />
        <Route path="cycle" element={<H.Cycle />} />
        <Route path="applicants" element={<H.Applicants />} />
        <Route path="applicants/:id" element={<H.ApplicantDetail />} />
        <Route path="assign" element={<H.Assign />} />
        <Route path="monitor" element={<H.Monitor />} />
        <Route path="outcomes" element={<H.Outcomes />} />
        <Route path="deliberation" element={<Navigate to="/hrmd/outcomes" replace />} />
        <Route path="bor" element={<Navigate to="/hrmd/outcomes?tab=bor" replace />} />
        <Route path="summary" element={<Navigate to="/hrmd/outcomes?tab=summary" replace />} />
        <Route path="activity" element={<H.Activity />} />
        <Route path="archive" element={<AR.Years />} />
        <Route path="archive/record/:id" element={<AR.RecordView />} />
        <Route path="archive/:year" element={<AR.Quarters />} />
        <Route path="archive/:year/:quarter" element={<AR.Applicants />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/admin" element={<RequireRole role="admin" />}>
        <Route index element={<AD.Accounts />} />
        <Route path="setup" element={<AD.Setup />} />
        <Route path="security" element={<AD.Security />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}