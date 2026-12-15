import { useState } from 'react';
import { useStore } from '../../store.jsx';
import { Badge, Button, Card, Confirm, Input, Modal, Notice, Select } from '../../components/ui.jsx';
import { CRITERIA } from '../../lib/points.js';
import { RankTables } from './RankTables.jsx';

function RequirementForm({ edit, onSave, onClose, types }) {
  const [f, setF] = useState({ criterion: edit?.criterion || CRITERIA[0].key, label: edit?.t.label || '', points: edit ? String(edit.t.points) : '' });
  const [errs, setErrs] = useState({});
  const [confirming, setConfirming] = useState(false);
  function submit() {
    const er = {};
    const pts = Number(f.points);
    if (!f.label.trim()) er.label = 'Enter a name for the requirement.';
    else if ((types[f.criterion] || []).some((t) => t.id !== edit?.t.id && t.label.toLowerCase() === f.label.trim().toLowerCase())) er.label = 'This category already has a requirement with that name.';
    if (f.points === '' || Number.isNaN(pts) || pts < 0) er.points = 'Enter a number, 0 or more.';
    setErrs(er);
    if (!Object.keys(er).length) setConfirming(true);
  }
  if (confirming) {
    return (
      <Confirm title={edit ? `Save changes to ${edit.t.label}?` : 'Add this requirement?'} confirmLabel={edit ? 'Save changes' : 'Add requirement'} onCancel={() => setConfirming(false)} onConfirm={() => onSave({ criterion: f.criterion, id: edit?.t.id, label: f.label.trim(), points: Number(f.points) })}>
        Changes apply to credentials added from now on.
      </Confirm>
    );
  }
  return (
    <Modal title={edit ? 'Edit requirement' : 'Add requirement'} onClose={onClose} actions={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>{edit ? 'Save changes' : 'Add requirement'}</Button></>}>
      <div className="form">
        <Select label="Credential category" value={f.criterion} disabled={!!edit} options={CRITERIA.map((c) => ({ value: c.key, label: c.label }))} onChange={(e) => setF({ ...f, criterion: e.target.value })} />
        <Input label="Requirement name" value={f.label} error={errs.label} onChange={(e) => setF({ ...f, label: e.target.value })} />
        <Input label="Raw points" inputMode="decimal" value={f.points} error={errs.points} onChange={(e) => setF({ ...f, points: e.target.value })} />
      </div>
    </Modal>
  );
}

function Requirements() {
  const { state, actions } = useStore();
  const [form, setForm] = useState(null);
  const [retire, setRetire] = useState(null);
  const [done, setDone] = useState(null);
  const types = state.setup.types || {};
  const crit = (key) => CRITERIA.find((c) => c.key === key)?.label;
  function save(r) {
    actions.saveRequirement(r.criterion, { id: r.id, label: r.label, points: r.points });
    setDone(r.id
      ? { title: 'Requirement saved', text: `${r.label} was saved with ${r.points} raw points. It applies to credentials added from now on. The change is recorded in the Security Log.` }
      : { title: 'Requirement added', text: `${r.label} was added under ${crit(r.criterion)} with ${r.points} raw points. It applies to credentials added from now on. The change is recorded in the Security Log.` });
    setForm(null);
  }
  function applyRetire() {
    const { key, t } = retire;
    actions.setRequirementRetired(key, t.id, !t.retired);
    setDone(t.retired
      ? { title: 'Requirement restored', text: `${t.label} can be picked for new credentials again. The change is recorded in the Security Log.` }
      : { title: 'Requirement retired', text: `${t.label} is retired. Past records keep it, and you can restore it any time. The change is recorded in the Security Log.` });
    setRetire(null);
  }
  return (
    <>
      <div className="row-between"><h2>Requirements and point values</h2><Button variant="secondary" onClick={() => setForm({})}>Add requirement</Button></div>
      <p className="small muted">Changes apply to credentials added from now on. Retired requirements stay on past records and cannot be picked for new credentials.</p>
      <div className="grid grid-2">
        {CRITERIA.map((c) => (
          <Card key={c.key} title={c.label}>
            {(types[c.key] || []).length === 0 ? <p className="small muted">No requirements.</p> : (
              <div className="list">
                {types[c.key].map((t) => (
                  <div className="row-between" key={t.id}>
                    <span><strong>{t.label}</strong> {t.retired && <Badge tone="gray">Retired</Badge>}<br /><span className="small muted">{t.points} raw points</span></span>
                    <span className="row">
                      <Button size="sm" variant="secondary" onClick={() => setForm({ edit: { criterion: c.key, t } })}>Edit</Button>
                      <Button size="sm" variant="ghost" onClick={() => setRetire({ key: c.key, t })}>{t.retired ? 'Restore' : 'Retire'}</Button>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>
      {form && <RequirementForm edit={form.edit} types={types} onSave={save} onClose={() => setForm(null)} />}
      {retire && (
        <Confirm title={retire.t.retired ? `Restore ${retire.t.label}?` : `Retire ${retire.t.label}?`} confirmLabel={retire.t.retired ? 'Restore' : 'Retire'} onCancel={() => setRetire(null)} onConfirm={applyRetire}>
          {retire.t.retired ? 'It can be picked for new credentials again.' : 'It stays on past records but cannot be picked for new credentials. You can restore it later.'}
        </Confirm>
      )}
      {done && <Notice title={done.title} label="Done" onClose={() => setDone(null)}>{done.text}</Notice>}
    </>
  );
}

export function Setup() {
  const [tab, setTab] = useState('rank');
  const tabs = [{ value: 'cat', label: 'Credential categories' }, { value: 'rank', label: 'Rank tables' }];
  return (
    <>
      <p className="muted">Scoring rules, eligibility requirements and rank tables.</p>
      <div className="tabs-line" role="tablist">
        {tabs.map((t) => <button key={t.value} type="button" role="tab" aria-selected={tab === t.value} className={tab === t.value ? 'active' : ''} onClick={() => setTab(t.value)}>{t.label}</button>)}
      </div>
      {tab === 'cat' ? <Requirements /> : <RankTables />}
    </>
  );
}