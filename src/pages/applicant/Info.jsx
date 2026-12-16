import { useState } from 'react';
import { BackLink, Badge, Banner, Button, Card, KV, Notice, PageHeader } from '../../components/ui.jsx';
import { statusOf, rankOf } from '../../data/mock.js';
import { CRITERIA } from '../../lib/points.js';
import { fmtDate, isPast, fmtDeadline } from '../../lib/format.js';
import { useMine } from './shared.jsx';

const daysLeft = (iso) => Math.max(0, Math.ceil((new Date(`${iso}T17:00:00`) - new Date()) / 86400000));
const STEP_TONE = { Done: 'green', Open: 'blue', Upcoming: 'gray' };

// A2 · Promotion cycle info
export function CycleInfo() {
  const { state, applicant, closed } = useMine();
  const c = state.cycle;
  const deadline = fmtDeadline(c.deadline, c.deadlineTime);
  const rows = [
    [fmtDate(c.orientation), 'Orientation', "HRMD walks applicants through the ISRP and this cycle's requirements.", isPast(c.orientation)],
    [`Until ${deadline}`, 'Credential submission', 'Submit in order: COA, then CFP requirements, then credentials.', isPast(c.deadline)],
    [`After ${fmtDate(c.deadline)}`, 'Evaluation', 'CAPP evaluators review your documents and may request corrections.', isPast(c.deliberation)],
    ...(c.resubmissionDeadline ? [[fmtDeadline(c.resubmissionDeadline, c.resubmissionTime), 'Resubmission deadline', 'Last day to resubmit documents an evaluator asked you to correct.', isPast(c.resubmissionDeadline, c.resubmissionTime)]] : []),
    [fmtDate(c.deliberation), 'Deliberation', 'The committee deliberates on all evaluated applications.', isPast(c.deliberation)],
    [fmtDeadline(c.revisionDeadline, c.revisionTime), 'Revision deadline', 'Last day to resubmit requested corrections and final revisions.', isPast(c.revisionDeadline)],
    ['After the BOR meeting', 'BOR decision recorded', "The Board of Regents decision is recorded on your application.", false],
  ];
  const firstOpen = rows.findIndex((r) => !r[3]);
  return (
    <>
      <BackLink to="/applicant/journey">My Promotion Journey</BackLink>
      <PageHeader title="Promotion cycle" sub={c.ay} />
      {!closed && <Banner tone="warn" title={`Credential submission closes ${deadline} · ${daysLeft(c.deadline)} days left`}>Submit your COA, CFP requirements and credentials before then. Late submissions are rejected by the system.</Banner>}
      <div className="journey">
        <Card title="Key dates">
          <p className="small muted">Set by HRMD for this cycle</p>
          <div className="table-wrap wrap">
            <table>
              <thead><tr><th>Date</th><th>What happens</th><th>Status</th></tr></thead>
              <tbody>
                {rows.map(([date, what, text, done], i) => {
                  const st = done ? 'Done' : i === firstOpen ? 'Open' : 'Upcoming';
                  return (
                    <tr key={what} className={st === 'Open' ? 'row-current' : ''}>
                      <td><strong>{date}</strong></td>
                      <td>{what}<br /><span className="small muted">{text}</span></td>
                      <td><Badge tone={STEP_TONE[st]}>{st}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        <aside className="stack">
          <Card title="Your application">
            <KV items={[['Cycle', c.ay], ['Current rank', rankOf(applicant)], ['Rank applied for', applicant.appliedRank], ['Application status', statusOf(applicant, state)]]} />
          </Card>
          <Card title="Deadline rules">
            <ul className="small">
              <li>Each stage can be submitted only until {deadline}.</li>
              <li>A saved draft is not a submission.</li>
              <li>When an evaluator requests a revision, you can resubmit until {c.resubmissionDeadline ? fmtDeadline(c.resubmissionDeadline, c.resubmissionTime) : fmtDeadline(c.revisionDeadline, c.revisionTime)}.</li>
            </ul>
            <Button to="/applicant/coa">Go to COA</Button>
          </Card>
        </aside>
      </div>
    </>
  );
}

const AGENDA = [
  'Overview of the 2005 Revised ISRP and rank categories',
  'COA, CFP requirements and credentials: what to prepare',
  'How the system computes points for each credential',
  'Reusing credentials the BOR approved before',
  'Timeline, deadlines and revision rules',
  'Open forum',
];
const MATERIALS = [['Orientation slides', 'PDF · 4.2 MB'], ['2005 Revised ISRP implementing guidelines', 'PDF · 1.1 MB'], ['Certificate of Authenticity (COA) template', 'DOCX · 48 KB'], ['Checklist of CFP requirements', 'PDF · 210 KB']];

// A3 · Orientation
export function Orientation() {
  const { state } = useMine();
  const [dl, setDl] = useState('');
  const c = state.cycle;
  return (
    <>
      <BackLink to="/applicant/journey">My Promotion Journey</BackLink>
      <PageHeader title="Orientation" sub="Posted by HRMD" />
      <div className="journey">
        <section className="stack">
          <Card title={`Faculty promotion orientation, ${c.ay}`}>
            <p className="small muted">From the Human Resource Management Division</p>
            <KV items={[['Date and time', `${fmtDate(c.orientation)} · 9:00 AM – 12:00 NN`], ['Venue', 'Audio-Visual Room, Administration Building'], ['Mode', 'In person, also streamed online'], ['Facilitator', 'HRMD with the CAPP evaluators']]} />
            <p>All faculty applying for promotion this cycle are expected to attend. The session explains the 2005 Revised ISRP, what to prepare for each submission stage, and how the system computes your points.</p>
            <strong>Agenda</strong>
            <ul>{AGENDA.map((a) => <li key={a}>{a}</li>)}</ul>
          </Card>
          <Card title="Materials from HRMD">
            <div className="list">
              {MATERIALS.map(([name, meta]) => (
                <div className="doc-row" key={name}>
                  <div className="item-main"><strong>{name}</strong><p className="small muted">{meta}</p></div>
                  <Button size="sm" variant="secondary" onClick={() => setDl(name)}>Download</Button>
                </div>
              ))}
            </div>
          </Card>
        </section>
        <aside className="stack">
          <Card title="Questions?">
            <p className="small muted">HRMD Office, Administration Building</p>
            <KV items={[['Email', 'hrmd@msunaawan.edu.ph'], ['Office hours', 'Mon–Fri, 8:00 AM – 5:00 PM']]} />
          </Card>
          <Card title="Next step">
            <p className="small">Read the rank credentials overview, then start your COA.</p>
            <div className="stack">
              <Button variant="secondary" to="/applicant/ranks">View rank credentials</Button>
              <Button to="/applicant/coa">Go to COA</Button>
            </div>
          </Card>
        </aside>
      </div>
      {dl && <Notice title="Download" onClose={() => setDl('')}>{dl} is not available in this demo. HRMD shares the real file.</Notice>}
    </>
  );
}

// Minimum points per level (ISRP rank categorization, Figma A4).
const RANKS = [
  ['Instructor', 'I 30 · II 40 · III 50', "Bachelor's degree in the field or an allied field, plus licensure where required"],
  ['Assistant Professor', 'I 60 · II 70 · III 80 · IV 90', "Master's degree in the field and a teaching rating of at least Very Satisfactory for 2 years"],
  ['Associate Professor', 'I 100 · II 110 · III 120 · IV 130 · V 140', "Doctorate in the field and Very Satisfactory for 4 semesters; or a Master's in the field, 3 years of teaching and one output (article, research or 2 papers)"],
  ['Full Professor', 'I 155 · II 170 · III 185 · IV 200 · V 215 · VI 230', 'Doctorate, 5 years in the MSU System (2 as Associate Professor), Very Satisfactory rating and an output'],
];
const HOW = {
  education: "Doctorate 65 · Master's 45 · Bachelor's 30 (5-year 35). Additional degree +15 / +10 / +5",
  experience: 'Per year: teaching in the field at MSU 5, elsewhere 4; research or extension 3. +5 for every unbroken 5 years at MSU',
  productivity: 'Book 25 · research article 15 (international refereed 100%, national 80%) · invention 30 · unpublished research 5',
  teaching: '(TER − 75) × 0.20 per semester; the average must be Very Satisfactory (85 or higher)',
  growth: 'Board exam 10 · civil service eligibility 5 · trainings 1–10 each, by scope and length',
  institutional: 'Per the Rank/Credential Setup values for your rank',
  extension: 'Per the Rank/Credential Setup values for your rank',
};

// A4 · Rank credentials overview
export function Ranks() {
  const { state, applicant } = useMine();
  const w = state.setup.weights[applicant.appliedRank] || {};
  const base = state.setup.base[applicant.appliedRank] ?? 0;
  return (
    <>
      <BackLink to="/applicant/journey">My Promotion Journey</BackLink>
      <PageHeader title="Rank credentials overview" sub="Requirements and point values per rank, from HRMD's Rank/Credential Setup (2005 Revised ISRP)" />
      <Banner title={`You are applying for ${applicant.appliedRank}`}>Check the minimum points and the entry requirements below.</Banner>
      <Card title="Ranks and minimum points">
        <div className="table-wrap wrap">
          <table>
            <thead><tr><th>Rank</th><th>Levels and minimum points</th><th>Entry requirements</th></tr></thead>
            <tbody>
              {RANKS.map(([rank, levels, req]) => (
                <tr key={rank} className={rank === applicant.appliedRank ? 'row-current' : ''}>
                  <td><strong>{rank}</strong>{rank === applicant.appliedRank && <><br /><Badge tone="blue">Applying for</Badge></>}</td>
                  <td>{levels}</td>
                  <td>{req}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Criteria and point values">
        <p className="small muted">Weights shown are for {applicant.appliedRank}</p>
        <div className="table-wrap wrap">
          <table>
            <thead><tr><th>Criterion</th><th>How points are earned</th><th className="num">Weight</th></tr></thead>
            <tbody>
              {CRITERIA.map((cr) => (
                <tr key={cr.key}><td><strong>{cr.label}</strong></td><td>{HOW[cr.key]}</td><td className="num">{w[cr.key] ?? '—'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted">Base points for {applicant.appliedRank}: {base}. Points are computed to 3 decimal places and only the grand total is rounded.</p>
      </Card>
    </>
  );
}