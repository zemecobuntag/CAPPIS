import { useState } from 'react';
import { useStore } from '../../store.jsx';
import { Badge, Banner, Button, Card, Input, Modal, PageHeader, Select } from '../../components/ui.jsx';
import { CRITERIA, RANK_NAMES } from '../../lib/points.js';

function RequirementForm({ edit, onSave, onClose, types }) {
  const [f, setF] = useState({ criterion: edit?.criterion || CRITERIA[0].key, label: edit?.t.label || '', points: edit ? String(edit.t.points) : '' });
  const [errs, setErrs] = useState({});
  function submit() {
    const er = {};
    const pts = Number(f.points);
    if (!f.label.trim()) er.label = 'Enter a name for the requirement.';
    else if ((types[f.criterion] || []).some((t) => t.id !== edit?.t.id && t.label.toLowerCase() === f.label.trim().toLowerCase())) er.label = 'This category already has a requirement with that name.';
    if (f.points === '' || Number.isNaN(pts) || pts < 0) er.points = 'Enter a number, 0 or more.';
    setErrs(er);
    if (!Object.keys(er).length) onSave({ criterion: f.criterion, id: edit?.t.id, label: f.label.trim(), points: pts });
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
  const [msg, setMsg] = useState('');
  const types = state.setup.types || {};
  function save(r) {
    actions.saveRequirement(r.criterion, { id: r.id, label: r.label, points: r.points });
    setMsg(r.id ? `"${r.label}" was updated.` : `"${r.label}" was added.`);
    setForm(null);
  }
  return (
    <>
      <div className="row-between"><h2>Requirements and point values</h2><Button variant="secondary" onClick={() => setForm({})}>Add requirement</Button></div>
      <p className="small muted">Changes apply to credentials added from now on. Retired requirements stay on past records and cannot be picked for new credentials.</p>
      {msg && <Banner tone="success">{msg}</Banner>}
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
                      <Button size="sm" variant="ghost" onClick={() => { actions.setRequirementRetired(c.key, t.id, !t.retired); setMsg(`"${t.label}" was ${t.retired ? 'restored' : 'retired'}.`); }}>{t.retired ? 'Restore' : 'Retire'}</Button>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>
      {form && <RequirementForm edit={form.edit} types={types} onSave={save} onClose={() => setForm(null)} />}
    </>
  );
}

export function Setup() {
  const { state, actions } = useStore();
  const [w, setW] = useState(() => structuredClone(state.setup.weights));
  const [rank, setRank] = useState('Associate Professor');
  const [b, setB] = useState(() => ({ ...state.setup.base }));
  const [errs, setErrs] = useState({});
  const [saved, setSaved] = useState(false);
  function submit(e) {
    e.preventDefault();
    const er = {};
    for (const r of RANK_NAMES) {
      for (const c of CRITERIA) {
        const v = Number(w[r][c.key]);
        if (w[r][c.key] === '' || Number.isNaN(v) || v < 0) er[`w-${r}-${c.key}`] = 'Enter a number, 0 or more.';
      }
    }
    for (const r of RANK_NAMES) {
      const v = Number(b[r]);
      if (b[r] === '' || Number.isNaN(v) || v < 0) er[`b-${r}`] = 'Enter a number, 0 or more.';
    }
    setErrs(er);
    const bad = RANK_NAMES.find((r) => CRITERIA.some((c) => er[`w-${r}-${c.key}`]));
    if (bad) setRank(bad);
    if (Object.keys(er).length) return setSaved(false);
    actions.saveSetup({ weights: Object.fromEntries(RANK_NAMES.map((r) => [r, Object.fromEntries(CRITERIA.map((c) => [c.key, Number(w[r][c.key])]))])), base: Object.fromEntries(RANK_NAMES.map((r) => [r, Number(b[r])])) });
    setSaved(true);
  }
  return (
    <>
      <PageHeader title="Rank & Points Setup" sub="Weights and base points used to compute applicant points." />
      {saved && <Banner tone="success" title="Setup saved">New points apply to credentials submitted from now on.</Banner>}
      <form className="form" onSubmit={submit} noValidate>
        <div className="grid grid-2">
          <Card title="Criteria weights">
            <Select label="Weights for" options={RANK_NAMES} value={rank} onChange={(e) => setRank(e.target.value)} />
            {CRITERIA.map((c) => <Input key={c.key} label={c.label} inputMode="decimal" value={w[rank][c.key]} error={errs[`w-${rank}-${c.key}`]} onChange={(e) => { setW({ ...w, [rank]: { ...w[rank], [c.key]: e.target.value } }); setSaved(false); }} />)}
          </Card>
          <Card title="Base points per rank">
            {RANK_NAMES.map((r) => <Input key={r} label={r} inputMode="decimal" value={b[r]} error={errs[`b-${r}`]} onChange={(e) => { setB({ ...b, [r]: e.target.value }); setSaved(false); }} />)}
          </Card>
        </div>
        <Button type="submit">Save setup</Button>
      </form>
      <Requirements />
    </>
  );
}
