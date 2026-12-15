import { useState } from 'react';
import { useStore } from '../../store.jsx';
import { Badge, Banner, Button, Confirm, Empty, Modal, PageHeader, Skeleton, Tabs, useLoading } from '../../components/ui.jsx';
import { evName } from './shared.jsx';
import { activeApplicants } from '../../data/mock.js';

export function Assign() {
  const { state, actions } = useStore();
  const loading = useLoading();
  const [tab, setTab] = useState('needs');
  const [sel, setSel] = useState([]);
  const [sheet, setSheet] = useState(null);
  const [evId, setEvId] = useState('');
  const [msg, setMsg] = useState('');
  const open = activeApplicants(state).filter((a) => a.progress === 2 || a.progress === 3);
  const needs = open.filter((a) => !a.evaluatorId);
  const has = open.filter((a) => a.evaluatorId);
  const list = tab === 'needs' ? needs : has;
  const evaluators = state.users.filter((u) => u.role === 'evaluator' && u.status !== 'deactivated');
  const load = (id) => activeApplicants(state).filter((a) => a.evaluatorId === id).length;
  const chosen = evaluators.find((e) => e.id === evId);
  const reassign = tab === 'has';
  const toggle = (id) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const close = () => { setSheet(null); setEvId(''); };

  return (
    <>
      <PageHeader title="Assign Evaluators" sub="Assign after the applicant submits CFP requirements. The evaluator screens the CFP before credentials open." />
      <Tabs value={tab} onChange={(v) => { setTab(v); setSel([]); setMsg(''); }} tabs={[{ value: 'needs', label: 'Needs evaluator', count: needs.length }, { value: 'has', label: 'Has evaluator', count: has.length }]} />
      {msg && <Banner tone="success">{msg}</Banner>}
      {loading ? <Skeleton rows={4} /> : list.length === 0 ? (
        <Empty title={tab === 'needs' ? 'All assigned' : 'No applicants with an evaluator'}>{tab === 'needs' ? 'Every applicant who submitted CFP requirements has an evaluator.' : 'Assigned applicants appear here until their evaluation is confirmed.'}</Empty>
      ) : (
        <div className="list">
          {list.map((a) => (
            <label key={a.id} className={`item${sel.includes(a.id) ? ' selected' : ''}`}>
              <input type="checkbox" checked={sel.includes(a.id)} onChange={() => toggle(a.id)} aria-label={`Select ${a.name}`} />
              <span className="item-main"><strong>{a.name}</strong><span className="small muted">{a.college}</span></span>
              {tab === 'has' ? <Badge tone="blue">{evName(state, a.evaluatorId)}</Badge> : <Badge tone="yellow">Needs evaluator</Badge>}
            </label>
          ))}
        </div>
      )}
      {!loading && list.length > 0 && (
        <div className="sticky-bar">
          <span><strong>{sel.length}</strong> selected</span>
          <Button disabled={sel.length === 0} onClick={() => setSheet('choose')}>{reassign ? 'Reassign evaluator' : 'Assign evaluator'}</Button>
        </div>
      )}
      {sheet === 'choose' && (
        <Modal title={reassign ? 'Choose new evaluator' : 'Choose evaluator'} onClose={close} actions={<><Button variant="secondary" onClick={close}>Cancel</Button><Button disabled={!evId} onClick={() => setSheet('confirm')}>Continue</Button></>}>
          <div className="list">
            {evaluators.map((e) => {
              const blocked = e.status !== 'active';
              return (
                <label key={e.id} className={`item${evId === e.id ? ' selected' : ''}`} style={blocked ? { opacity: 0.55 } : null}>
                  <input type="radio" name="ev" disabled={blocked} checked={evId === e.id} onChange={() => setEvId(e.id)} />
                  <span className="item-main"><strong>{e.name}</strong><span className="small muted">{load(e.id)} applicants</span></span>
                  {blocked && <Badge tone={e.status === 'restricted' ? 'red' : 'gray'}>{e.status === 'restricted' ? 'Restricted' : 'Deactivated'}</Badge>}
                </label>
              );
            })}
          </div>
        </Modal>
      )}
      {sheet === 'confirm' && chosen && (
        <Confirm title={reassign ? 'Confirm reassignment' : 'Confirm assignment'} confirmLabel={reassign ? 'Reassign' : 'Assign'} onCancel={close} onConfirm={() => { actions.assign(sel, chosen.id, reassign); setMsg(`${reassign ? 'Reassigned' : 'Assigned'} ${sel.length} applicant${sel.length > 1 ? 's' : ''} ${reassign ? 'to' : 'to'} ${chosen.name}.`); setSel([]); close(); }}>
          {reassign ? 'Reassign' : 'Assign'} {sel.length} applicant{sel.length > 1 ? 's' : ''} to {chosen.name}? The applicants are notified.
        </Confirm>
      )}
    </>
  );
}