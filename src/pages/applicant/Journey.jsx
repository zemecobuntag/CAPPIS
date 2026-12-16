import { Link } from 'react-router-dom';
import { Badge, Banner, Button, Card, KV, PageHeader } from '../../components/ui.jsx';
import { Icon } from '../../components/icons.jsx';
import { statusOf, rankOf, appliedOf } from '../../data/mock.js';
import { fmtDate, fmtDeadline } from '../../lib/format.js';
import { useMine } from './shared.jsx';

// Minimum points for level I of each rank (ISRP, Figma A4).
const MIN_POINTS = { Instructor: 30, 'Assistant Professor': 60, 'Associate Professor': 100, 'Full Professor': 155 };
const TONES = { Submitted: 'green', Open: 'green', 'For revision': 'yellow', Closed: 'red', Locked: 'gray' };
const daysLeft = (iso) => Math.max(0, Math.ceil((new Date(`${iso}T17:00:00`) - new Date()) / 86400000));

export function Journey() {
  const { state, applicant, p, cleared, closed, open } = useMine();
  const c = state.cycle;
  const status = (done, isOpen, prefix) =>
    open(prefix) ? 'For revision' : done ? 'Submitted' : !isOpen ? 'Locked' : closed ? 'Closed' : 'Open';
  const stages = [
    { n: 1, title: 'COA', to: '/applicant/coa', st: status(p >= 1, true, 'coa'), lock: '',
      text: 'Certificate of Authenticity. Certify that the documents you submit this cycle are true copies.',
      chips: ['Signed COA'], foot: p >= 1 ? '1 document' : '1 document · not uploaded yet' },
    { n: 2, title: 'CFP requirements', to: '/applicant/cfp', st: status(p >= 2, p >= 1, 'cfp'), lock: 'Opens after you submit the COA',
      text: `Qualification requirements for ${applicant.appliedRank}.`,
      chips: ['I. Permanent status', 'II. Two years of service', 'III. At least 3 units', 'IV. Route 3: TER', '1. Publication', '2. Two researches'], foot: '6 items' },
    { n: 3, title: 'Credentials', to: '/applicant/credentials', st: status(p >= 3, p >= 2 && cleared, 'cred'), lock: 'Opens after you submit CFP requirements',
      text: 'Your credentials under the seven ISRP criteria. The system computes your points.',
      chips: ['Educational attainment', 'Work experience', 'Productivity', 'TER', 'Professional growth', 'Institutional service', 'Extension'], foot: '7 criteria · You can reuse BOR-approved credentials' },
  ];
  const submitted = Math.min(p, 3);
  const deadline = fmtDeadline(c.deadline, c.deadlineTime);
  return (
    <>
      <PageHeader title="My Promotion Journey" sub={`${c.ay} · ${rankOf(applicant)} → ${appliedOf(applicant)}`} actions={<Badge>{statusOf(applicant, state)}</Badge>} />
      <Banner tone="warn" title={`${submitted} of 3 stages submitted${closed ? '' : ` · ${daysLeft(c.deadline)} days left`}`}>
        Submit all three stages in order before {deadline}. Late submissions are rejected.
        <span className="bar"><span style={{ width: `${(submitted / 3) * 100}%` }} /></span>
      </Banner>
      <div className="journey">
        <section className="stack">
          <h2>Submission stages</h2>
          {stages.map((s) => (
            <Card key={s.n} className={`stage${s.st === 'Open' || s.st === 'For revision' ? ' stage-current' : ''}${s.st === 'Locked' ? ' stage-locked' : ''}`}>
              <div className="row-between">
                <div className="row"><span className="step-num">{s.n}</span><strong>{s.title}</strong><Badge tone={TONES[s.st]}>{s.st}</Badge></div>
                {s.st === 'Locked' ? <span className="small muted">🔒 {s.lock}</span>
                  : <Button size="sm" variant={s.st === 'Submitted' ? 'secondary' : 'primary'} to={s.to}>{s.st === 'Submitted' ? 'View' : s.st === 'For revision' ? 'Fix and resubmit' : `Start ${s.title}`}</Button>}
              </div>
              <p className="small muted">{s.text}</p>
              <div className="chips">{s.chips.map((t) => <span key={t} className="chip">{t}</span>)}</div>
              <p className="small muted">{s.foot}</p>
            </Card>
          ))}
        </section>
        <aside className="stack">
          <Card title="Key dates">
            <KV items={[
              ['Orientation', fmtDate(c.orientation)],
              ['Submission deadline', deadline],
              ['Deliberation', fmtDate(c.deliberation)],
              ['Revision deadline', fmtDeadline(c.revisionDeadline, c.revisionTime)],
            ]} />
            <Button variant="secondary" to="/applicant/cycle">View promotion cycle</Button>
          </Card>
          <Card title="Before you start">
            <div className="list">
              <div className="doc-link"><Icon name="book-open" className="" /><div className="item-main"><strong>Orientation</strong><p className="small muted">Slides and templates from HRMD</p><Link to="/applicant/orientation">View orientation ›</Link></div></div>
              <div className="doc-link"><Icon name="award" className="" /><div className="item-main"><strong>Rank credentials overview</strong><p className="small muted">Requirements and points per rank</p><Link to="/applicant/ranks">View ranks and points ›</Link></div></div>
            </div>
          </Card>
          <Card title="Your target">
            <KV items={[
              ['Current rank', rankOf(applicant)],
              ['Applying for', appliedOf(applicant)],
              ['Minimum points', `${MIN_POINTS[applicant.appliedRank] ?? '—'} (${applicant.appliedRank} I)`],
            ]} />
          </Card>
        </aside>
      </div>
    </>
  );
}