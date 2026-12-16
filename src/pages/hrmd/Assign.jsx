import { useState } from 'react';
import { useStore } from '../../store.jsx';
import { Badge, Banner, Button, Check, Empty, Modal, Notice, PageHeader, Skeleton, Tabs, useLoading } from '../../components/ui.jsx';
import { fmtDate } from '../../lib/format.js';
import { evName } from './shared.jsx';
import { activeApplicants } from '../../data/mock.js';

// Figma H4.1–H4.4 · Assign Evaluators.
export function Assign() {
  const { state, actions } = useStore();
  const loading = useLoading();
  const [tab, setTab] = useState('needs');
  const [sel, setSel] = useState([]);
  const [q, setQ] = useState('');
  const [college, setCollege] = useState('All colleges');
  const [sheet, setSheet] = useState(false);
  const [evId, setEvId] = useState('');
  const [reason, setReason] = useState('');
  const [emailOld, setEmailOld] = useState(true);
  const [notice, setNotice] = useState(null);
  const open = activeApplicants(state).filter((a) => a.progress === 2 || a.progress === 3);
  const needs = open.filter((a) => !a.evaluatorId);
  const has = open.filter((a) => a.evaluatorId);
  const base = tab === 'needs' ? needs : has;
  const colleges = ['All colleges', ...new Set(open.map((a) => a.college))];
  const list = base.filter((a) => (college === 'All colleges' || a.college === college) && `${a.name} ${a.college}`.toLowerCase().includes(q.trim().toLowerCase()));
  const evaluators = state.users.filter((u) => u.role === 'evaluator' && u.status !== 'deactivated');
  const load = (id) => activeApplicants(state).filter((a) => a.evaluatorId === id).length;
  const reassign = tab === 'has';
  const picked = state.applicants.filter((a) => sel.includes(a.id));
  const current = reassign && picked.length === 1 ? picked[0].evaluatorId : null;
  const chosen = evaluators.find((e) => e.id === evId);
  const toggle = (id) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const allOn = list.length > 0 && list.every((a) => sel.includes(a.id));
  const close = () => { setSheet(false); setEvId(''); setReason(''); setEmailOld(true); };
  function save() {
    actions.assign(sel, chosen.id, reassign, reason.trim());
    setNotice(`${sel.length} applicant${sel.length > 1 ? 's were' : ' was'} ${reassign ? 'reassigned' : 'assigned'} to ${chosen.name}. ${reassign ? 'The applicant and both evaluators are' : 'The evaluator and the applicants are'} emailed.`);
    setSel([]);
    close();
  }
  return (
    <>
      <PageHeader title="Assign Evaluators" sub="Assign after the applicant submits CFP requirements. The evaluator screens the CFP before credentials open." />
      <Tabs value={tab} onChange={(v) => { setTab(v); setSel([]); }} tabs={[{ value: 'needs', label: 'Needs evaluator', count: needs.length }, { value: 'has', label: 'Has evaluator', count: has.length }]} />
      <div className="row">
        <input className="filter-input" style={{ width: 260 }} type="search" aria-label="Search applicant or college" placeholder="Search applicant or college" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="filter-input" aria-label="Filter by college" value={college} onChange={(e) => setCollege(e.target.value)}>{colleges.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      {sel.length > 0 && (
        <div className="select-bar">
          <span><strong>{sel.length} selected</strong> · {reassign ? `currently with ${[...new Set(picked.map((a) => evName(state, a.evaluatorId)))].join(', ')}` : 'waiting for an evaluator'}</span>
          <span className="row">
            <Button className="btn-yellow" onClick={() => setSheet(true)}>{reassign ? 'Reassign evaluator' : 'Assign evaluator'}</Button>
            <Button variant="secondary" onClick={() => setSel([])}>Clear selection</Button>
          </span>
        </div>
      )}
      {loading ? <Skeleton rows={4} /> : list.length === 0 ? (
        <Empty title={base.length ? 'No matching applicant' : tab === 'needs' ? 'All assigned' : 'No applicants with an evaluator'}>{base.length ? 'Try another search or college.' : tab === 'needs' ? 'Every applicant who submitted CFP requirements has an evaluator.' : 'Assigned applicants appear here until their evaluation is confirmed.'}</Empty>
      ) : (
        <div className="table-wrap soft wrap"><table>
          <thead><tr>
            <th><input type="checkbox" aria-label="Select all" checked={allOn} onChange={() => setSel(allOn ? [] : list.map((a) => a.id))} /></th>
            <th>Applicant</th><th>College</th><th>Current rank</th><th>Rank applied for</th>{reassign ? <><th>Evaluator</th><th>Assigned on</th></> : <th>CFP submitted</th>}<th>Action</th>
          </tr></thead>
          <tbody>{list.map((a) => (
            <tr key={a.id} className={sel.includes(a.id) ? 'row-selected' : ''}>
              <td><input type="checkbox" aria-label={`Select ${a.name}`} checked={sel.includes(a.id)} onChange={() => toggle(a.id)} /></td>
              <td><strong>{a.name}</strong></td>
              <td>{a.college}</td>
              <td>{a.rank}</td>
              <td>{a.appliedRank}</td>
              {reassign ? <><td>{evName(state, a.evaluatorId)}</td><td>{a.assignedAt ? fmtDate(a.assignedAt) : '—'}</td></> : <td>{a.cfpAt ? fmtDate(a.cfpAt) : '—'}</td>}
              <td><span className="stack-sm">
                <Button size="sm" to={`/hrmd/applicants/${a.id}`}>View</Button>
                {reassign && <Button size="sm" variant="secondary" onClick={() => { setSel([a.id]); setSheet(true); }}>Reassign</Button>}
              </span></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {!loading && <p className="small muted">Showing {list.length === base.length ? `all ${base.length}` : `${list.length} of ${base.length}`} applicants</p>}
      {sheet && (
        <Modal title={reassign ? 'Reassign evaluator' : 'Assign evaluator'} onClose={close} actions={<><Button variant="secondary" onClick={close}>Cancel</Button><Button disabled={!chosen || chosen.id === current} onClick={save}>{chosen ? `${reassign ? 'Reassign' : 'Assign'} to ${chosen.name}` : reassign ? 'Reassign' : 'Assign'}</Button></>}>
          <p className="small muted">{picked.length === 1 ? `${picked[0].name} · ${picked[0].college}${current ? ` · currently with ${evName(state, current)}` : ''}` : `${picked.length} applicants: ${picked.map((a) => a.name).join(', ')}`}</p>
          {!reassign && <p className="small">Choose one CAPP evaluator for the selected applicants.</p>}
          <div className="list">
            {evaluators.map((e) => {
              const blocked = e.status !== 'active' || e.id === current;
              return (
                <label key={e.id} className={`item${evId === e.id ? ' selected' : ''}`} style={blocked ? { opacity: 0.55 } : null}>
                  <input type="radio" name="ev" disabled={blocked} checked={evId === e.id} onChange={() => setEvId(e.id)} />
                  <span className="item-main"><strong>{e.name}</strong><span className="small muted">{e.id === current ? 'Current evaluator' : `${load(e.id)} applicant${load(e.id) === 1 ? '' : 's'} assigned`}</span></span>
                  {e.status === 'restricted' && <Badge tone="red">Restricted</Badge>}
                </label>
              );
            })}
          </div>
          {reassign && (
            <>
              <div className="field">
                <label htmlFor="reassign-reason">Reason (optional)</label>
                <input id="reassign-reason" placeholder="For example: workload or conflict of interest" value={reason} onChange={(e) => setReason(e.target.value)} />
                <small className="small muted">Shown in the Activity Log with the change.</small>
              </div>
              {current && <Banner tone="warn" title={`${evName(state, current)} will no longer be able to open ${picked[0].name}'s records.`}>Evaluation work {evName(state, current)} already started stays in the record.</Banner>}
              {current && <Check checked={emailOld} onChange={(e) => setEmailOld(e.target.checked)}>Also email {evName(state, current)} that this applicant was reassigned</Check>}
            </>
          )}
        </Modal>
      )}
      {notice && <Notice title={reassign ? 'Evaluator reassigned' : 'Evaluator assigned'} label="Done" onClose={() => setNotice(null)}>{notice}</Notice>}
    </>
  );
}