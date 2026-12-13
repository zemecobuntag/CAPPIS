import { useNavigate } from 'react-router-dom';
import { Credentials, ReuseDialog } from './Credentials.jsx';

// A15/A16 · The reuse popup over the Credentials page, so old links to /applicant/credentials/reuse still work.
export function Reuse() {
  const nav = useNavigate();
  return (
    <>
      <Credentials />
      <ReuseDialog onClose={() => nav('/applicant/credentials')} />
    </>
  );
}