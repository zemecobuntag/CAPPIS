import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../../store.jsx';
import { Badge, Banner, Button, Empty, Input, Modal, Notice, PageHeader, Tabs, Textarea } from '../../components/ui.jsx';
import { downloadCsv, fmtDate } from '../../lib/format.js';
import { computedRank, fmt } from '../../lib/points.js';
import { activeApplicants, BOR, DELIB, OUTCOME_TONE } from '../../data/mock.js';
import { evName } from './shared.jsx';

// Shared search, college filter and Ready / Recorded chips for the Outcomes tabs (Figma H5).
function Filters({ q, setQ, college, setCollege, colleges, chips, chip, setChip }) {
  return (
    <div className="row">
      <input className="filter-input" style={{ width: 260 }} type="search" aria-label="Search applicant or college" placeholder="Search applicant or college" value={q} onChange={(e) => setQ(e.target.value)} />
      <select className="filter-input" aria-label="Filter by college" value={college} onChange={(e) => setCollege(e.target.value)}>{colleges.map((c) => <option key={c}>{c}</option>)}</select>
      {chips && chips.map(([k, l]) => <button key={k} type="button" className={`chip${chip === k ? ' on' : ''}`} aria-pressed={chip === k} onClick={() => setChip(k)}>{l}</button>)}
    </div>
  );
}

function useFilter(list) {
  const [q, setQ] = useState('');
  const [college, setCollege] = useState('All colleges');
  const colleges = ['All colleges', ...new Set(list.map((a) => a.college))];
  const keep = (a) => (college === 'All colleges' || a.college === college) && `${a.name} ${a.college}`.toLowerCase().includes(q.trim().toLowerCase());
  return { q, setQ, college, setCollege, colleges, keep };
}

function Shown({ n, total, extra = '' }) {
  const { state } = useStore();
  return <p className="small muted row-between"><span>Showing {n === total ? `all ${total}` : `${n} of ${total}`} applicant{total === 1 ? '' : 's'}{extra}</span>{state.cycleClosed === true && <span>Read-only</span>}</p>;
}

export function Deliberation() {
  const { state, actions } = useStore();
  const ready = activeApplicants(state).filter((a) => a.progress === 4 && state.evaluations[a.id]?.confirmed && !state.deliberation[a.id]);
  const recorded = activeApplicants(state).filter((a) => state.deliberation[a.id]);
  const [chip, setChip] = useState(state.cycleClosed === true ? 'recorded' : 'ready');
  const fl = useFilter([...ready, ...recorded]);
  const [target, setTarget] = useState(null);
  const [f, setF] = useState({ outcome: DELIB.REC, remarks: '', corrections: '' });
  const [errs, setErrs] = useState({});
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState('');
  const base = chip === 'ready' ? ready : recorded;
  const list = base.filter(fl.keep);
  const open = (a) => { setTarget(a); setF({ outcome: DELIB.REC, remarks: '', corrections: '' }); setErrs({}); };
  function ask() {
    const er = {};
    if (!f.remarks.trim()) er.remarks = "State the committee's basis for this outcome.";
    if (f.outcome === DELIB.CORR && !f.corrections.trim()) er.corrections = 'Add at least one correction.';
    setErrs(er);
    if (!Object.keys(er).length) setConfirm(true);
  }
  function save() {
    actions.recordDeliberation(target.id, { outcome: f.outcome, remarks: f.remarks.trim(), corrections: f.outcome === DELIB.CORR ? f.corrections.trim() : '', revisionDeadline: f.outcome === DELIB.CORR ? state.cycle.revisionDeadline : null });
    setNotice(`${target.name}: ${f.outcome}. The applicant is emailed and the outcome is recorded in the Activity Log.`);
    setConfirm(false);
    setTarget(null);
  }
  return (
    <>
      <Filters {...fl} chips={[['ready', `Ready ${ready.length}`], ['recorded', `Recorded ${recorded.length}`]]} chip={chip} setChip={setChip} />
      {list.length === 0 ? <Empty title={chip === 'ready' ? 'No applicants ready' : 'No outcomes recorded yet'}>{chip === 'ready' ? 'Applicants appear here after their evaluator confirms the evaluation.' : 'Recorded outcomes appear here.'}</Empty> : (
        <div className="table-wrap soft wrap"><table>
          <thead><tr><th>Applicant</th><th>College</th><th>Rank applied for</th><th>Evaluator</th><th>Evaluator outcome</th><th>{chip === 'ready' ? 'Action' : 'Deliberation outcome'}</th></tr></thead>
          <tbody>{list.map((a) => (
            <tr key={a.id}>
              <td><strong>{a.name}</strong></td>
              <td>{a.college}</td>
              <td>{a.appliedRank}</td>
              <td>{evName(state, a.evaluatorId)}</td>
              <td><Badge tone={OUTCOME_TONE[state.evaluations[a.id]?.outcome] || 'gray'}>{state.evaluations[a.id]?.outcome}</Badge></td>
              <td>{chip === 'ready' ? <Button size="sm" disabled={state.cycleClosed === true} onClick={() => open(a)}>Record outcome</Button> : <><Badge tone={OUTCOME_TONE[state.deliberation[a.id].outcome] || 'gray'}>{state.deliberation[a.id].outcome}</Badge>{state.deliberation[a.id].corrections && <><br /><span className="small muted">Corrections due {fmtDate(state.deliberation[a.id].revisionDeadline)}</span></>}</>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <Shown n={list.length} total={base.length} />
      {target && !confirm && (
        <Modal title="Record deliberation outcome" onClose={() => setTarget(null)} actions={<><Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button><Button onClick={ask}>Save outcome</Button></>}>
          <p className="small muted"><strong>{target.name}</strong> · Evaluator: {evName(state, target.evaluatorId)} · Evaluator outcome: {state.evaluations[target.id]?.outcome}</p>
          <p className="small"><strong>Outcome *</strong></p>
          <div className="choice-list">
            {[DELIB.REC, DELIB.CORR, DELIB.NOT].map((v) => <label key={v} className={f.outcome === v ? 'on' : ''}><input type="radio" name="delib" checked={f.outcome === v} onChange={() => setF({ ...f, outcome: v })} />{v}</label>)}
          </div>
          <Textarea label="Reason for decision *" placeholder="State the committee's basis for this outcome" value={f.remarks} error={errs.remarks} hint={f.outcome === DELIB.REC ? 'Printed with the recommended rank and effectivity on the exported evaluation forms.' : 'Included in the email to the applicant.'} onChange={(e) => setF({ ...f, remarks: e.target.value })} />
          {f.outcome === DELIB.CORR && <Textarea label="Required corrections *" placeholder="Add one correction per line" value={f.corrections} error={errs.corrections} hint={`Revision deadline in the email: ${fmtDate(state.cycle.revisionDeadline)}, from the promotion cycle.`} onChange={(e) => setF({ ...f, corrections: e.target.value })} />}
          <p className="small muted">Once saved, an outcome cannot be changed. The applicant is emailed and it is recorded in the Activity Log.</p>
        </Modal>
      )}
      {confirm && target && (
        <Modal title="Save this outcome?" onClose={() => setConfirm(false)} actions={<><Button variant="secondary" onClick={() => setConfirm(false)}>Go back</Button><Button onClick={save}>Save outcome</Button></>}>
          <p>{target.name} · <strong>{f.outcome}</strong>{f.outcome === DELIB.REC ? ` · ${target.appliedRank}` : ''}</p>
          <p className="small muted">This cannot be changed after saving. The applicant is emailed{f.outcome === DELIB.CORR ? ' with the corrections and the revision deadline' : ''}.</p>
        </Modal>
      )}
      {notice && <Notice title="Outcome saved" label="Done" onClose={() => setNotice('')}>{notice}</Notice>}
    </>
  );
}

function SummaryTab() {
  const { state, actions } = useStore();
  const all = activeApplicants(state).filter((a) => a.evaluatorId && a.progress >= 3);
  const fl = useFilter(all);
  const [notice, setNotice] = useState('');
  const list = all.filter(fl.keep);
  const status = (a) => (!state.evaluations[a.id]?.confirmed ? ['Evaluation not complete', 'gray'] : !state.deliberation[a.id] ? ['Deliberation not recorded', 'gray'] : ['Ready', 'green']);
  function exportOne(a) {
    const ev = state.evaluations[a.id];
    const del = state.deliberation[a.id];
    downloadCsv(`cappis-summary-${a.id}.csv`, [
      ['Applicant', 'College', 'Evaluator', 'Total points', 'Computed rank', 'Evaluator outcome', 'Deliberation outcome', 'Reason', 'Corrections'],
      [a.name, a.college, evName(state, a.evaluatorId), fmt(a.points), computedRank(a.points, state.setup), ev.outcome, del.outcome, del.remarks || '', del.corrections || 'None'],
    ]);
    actions.markExported(a.id);
    setNotice(`${a.name}'s evaluation summary was saved as a .csv file that opens in Excel.`);
  }
  return (
    <>
      <Filters {...fl} />
      {list.length === 0 ? <Empty title="No applicants yet">Applicants appear here once they submit credentials.</Empty> : (
        <div className="table-wrap soft wrap"><table>
          <thead><tr><th>Applicant</th><th className="num">Points</th><th>Evaluator outcome</th><th>Deliberation outcome</th><th>Corrections</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{list.map((a) => { const [s, tone] = status(a); const del = state.deliberation[a.id]; return (
            <tr key={a.id}>
              <td><strong>{a.name}</strong></td>
              <td className="num">{state.evaluations[a.id]?.confirmed ? fmt(a.points) : '—'}</td>
              <td>{state.evaluations[a.id]?.confirmed ? state.evaluations[a.id].outcome : '—'}</td>
              <td>{del ? <Badge tone={OUTCOME_TONE[del.outcome] || 'gray'}>{del.outcome}</Badge> : <Badge tone="blue">Not recorded yet</Badge>}</td>
              <td>{del?.corrections || 'None'}</td>
              <td><Badge tone={tone}>{s}</Badge></td>
              <td><Button size="sm" disabled={s !== 'Ready'} onClick={() => exportOne(a)}>Export Excel</Button></td>
            </tr>
          ); })}</tbody>
        </table></div>
      )}
      <Shown n={list.length} total={all.length} extra=" · one Excel file per applicant" />
      {notice && <Notice title="Summary exported" label="Done" onClose={() => setNotice('')}>{notice}</Notice>}
    </>
  );
}

export function Bor() {
  const { state, actions } = useStore();
  const ready = activeApplicants(state).filter((a) => a.progress === 5 && state.deliberation[a.id]?.outcome === DELIB.REC && !state.bor[a.id]);
  const recorded = activeApplicants(state).filter((a) => state.bor[a.id]);
  const [chip, setChip] = useState(state.cycleClosed === true ? 'recorded' : 'ready');
  const fl = useFilter([...ready, ...recorded]);
  const [target, setTarget] = useState(null);
  const [f, setF] = useState({ decision: BOR.YES, number: '', date: '', note: '' });
  const [errs, setErrs] = useState({});
  const [notice, setNotice] = useState('');
  const base = chip === 'ready' ? ready : recorded;
  const list = base.filter(fl.keep);
  function save() {
    const er = {};
    if (!f.number.trim()) er.number = 'Enter the resolution number.';
    else if (!/\d/.test(f.number)) er.number = 'Enter the resolution number, e.g. BOR Resolution No. 045, S. 2027.';
    if (!f.date) er.date = 'Choose the resolution date.';
    else if (new Date(`${f.date}T23:59:59`) < new Date(state.deliberation[target.id].at)) er.date = 'The resolution date cannot be before the deliberation.';
    setErrs(er);
    if (Object.keys(er).length) return;
    actions.recordBor(target.id, { decision: f.decision, number: f.number.trim(), date: f.date, note: f.note.trim() });
    setNotice(`${target.name}: ${f.decision} (${f.number.trim()}). The applicant is emailed. This cannot be changed after saving.`);
    setTarget(null);
  }
  return (
    <>
      <Filters {...fl} chips={[['ready', `Ready ${ready.length}`], ['recorded', `Recorded ${recorded.length}`]]} chip={chip} setChip={setChip} />
      {list.length === 0 ? <Empty title={chip === 'ready' ? 'No applicants waiting' : 'No BOR decisions yet'}>{chip === 'ready' ? 'Applicants appear here after a Recommended for Promotion deliberation outcome.' : 'Recorded decisions appear here.'}</Empty> : (
        <div className="table-wrap soft wrap"><table>
          <thead><tr><th>Applicant</th><th>College</th><th>Deliberation outcome</th><th>Summary exported</th><th>{chip === 'ready' ? 'Action' : 'BOR decision'}</th></tr></thead>
          <tbody>{list.map((a) => (
            <tr key={a.id}>
              <td><strong>{a.name}</strong></td>
              <td>{a.college}</td>
              <td><Badge tone="green">{state.deliberation[a.id].outcome}</Badge></td>
              <td>{a.summaryExportedAt ? <Badge tone="green">Exported {fmtDate(a.summaryExportedAt)}</Badge> : <Badge tone="blue">Not exported yet</Badge>}</td>
              <td>{chip === 'ready' ? <Button size="sm" disabled={state.cycleClosed === true} onClick={() => { setTarget(a); setF({ decision: BOR.YES, number: '', date: '', note: '' }); setErrs({}); }}>Record decision</Button> : <><Badge tone={OUTCOME_TONE[state.bor[a.id].decision] || 'green'}>{state.bor[a.id].decision}</Badge><br /><span className="small muted">{state.bor[a.id].number} · {fmtDate(state.bor[a.id].date)}</span></>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <Shown n={list.length} total={base.length} />
      {target && (
        <Modal title="Record BOR decision" onClose={() => setTarget(null)} actions={<><Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button><Button onClick={save}>Save decision</Button></>}>
          <p className="small muted"><strong>{target.name}</strong> · {state.deliberation[target.id].outcome} · {target.appliedRank}</p>
          <div className="choice-list">
            {[BOR.YES, BOR.NO].map((v) => <label key={v} className={f.decision === v ? 'on' : ''}><input type="radio" name="bor" checked={f.decision === v} onChange={() => setF({ ...f, decision: v })} />{v}</label>)}
          </div>
          <Input label="Resolution number *" placeholder="BOR Resolution No. 045, S. 2027" value={f.number} error={errs.number} onChange={(e) => setF({ ...f, number: e.target.value })} />
          <Input label="Resolution date *" type="date" value={f.date} error={errs.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          <Textarea label="Note (optional)" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
          <p className="small muted">This cannot be changed after saving. The applicant is emailed and it is recorded in the Activity Log.</p>
        </Modal>
      )}
      {notice && <Notice title="BOR decision recorded" label="Done" onClose={() => setNotice('')}>{notice}</Notice>}
    </>
  );
}

const SUB = {
  deliberation: "Record the committee's outcome and recommendation for each applicant.",
  summary: 'Final evaluation summary per applicant, exported for the BOR. Each export is one Excel file and is logged.',
  bor: 'Record the BOR decision for applicants with a recorded deliberation outcome.',
};

// Figma H5: one Outcomes page with Deliberation, Summary and BOR Decision tabs.
export function Outcomes() {
  const { state } = useStore();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'deliberation';
  const act = activeApplicants(state);
  const counts = {
    deliberation: act.filter((a) => a.progress === 4 && state.evaluations[a.id]?.confirmed && !state.deliberation[a.id]).length,
    summary: act.filter((a) => a.evaluatorId && a.progress >= 3).length,
    bor: act.filter((a) => a.progress === 5 && state.deliberation[a.id]?.outcome === DELIB.REC && !state.bor[a.id]).length,
  };
  return (
    <>
      <PageHeader title="Outcomes" sub={SUB[tab] || SUB.deliberation} actions={<>
        <span className="small muted">Cycle</span>
        <select className="filter-input" style={{ minWidth: 210 }} aria-label="Cycle" value="current" onChange={() => {}}><option value="current">{state.cycle.ay} · {state.cycleClosed ? 'Closed' : 'Active'}</option></select>
      </>} />
      <div className="row">
        <span className="pill">Deliberation date: {fmtDate(state.cycle.deliberation)}</span>
        <span className="pill">Revision deadline: {fmtDate(state.cycle.revisionDeadline)}</span>
      </div>
      {state.cycleClosed && <Banner>Viewing <strong>{state.cycle.ay}</strong> · Closed · read-only. Recording outcomes and decisions is turned off.</Banner>}
      <Tabs value={tab} onChange={(v) => setParams(v === 'deliberation' ? {} : { tab: v })} tabs={[{ value: 'deliberation', label: 'Deliberation', count: counts.deliberation }, { value: 'summary', label: 'Summary', count: counts.summary }, { value: 'bor', label: 'BOR Decision', count: counts.bor }]} />
      {tab === 'summary' ? <SummaryTab /> : tab === 'bor' ? <Bor /> : <Deliberation />}
    </>
  );
}