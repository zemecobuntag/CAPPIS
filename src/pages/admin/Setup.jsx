import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../store.jsx';
import { Badge, Button, Card, Input, Modal, Notice, Select, Textarea } from '../../components/ui.jsx';
import { CRITERIA, WEIGHTED_RANKS } from '../../lib/points.js';
import { fmtDate } from '../../lib/format.js';
import { RankTables } from './RankTables.jsx';

// Figma 01: considerations for promotion and entry requirements (Part I, Rank Categorization).
export const CONSIDERATIONS = [
  { item: 'I', text: 'At least probationary status', check: 'Status check', docs: ['Copy of the appointment', 'Service record'] },
  { item: 'II', text: 'Has served the University for at least two years', check: 'Minimum 2 years', docs: ['Service record'] },
  { item: 'III', text: 'Handling at least three (3) units at the time of evaluation', check: 'Minimum 3 units', docs: ['Report on faculty teaching load'] },
  { item: 'IV', text: 'Satisfying at least one of the following: degree conferred, degree on own time, or TER plus rank requirement', check: '3 routes', docs: [] },
];
// Option counts per rank from Figma 01; option texts are entered for Assistant Professor (Figma 07).
export const ENTRY = [
  { rank: 'Instructor', count: 1 },
  { rank: 'Assistant Professor', options: [
    "A Master's degree in one's field of specialization plus an average TER of at least Very Satisfactory for the last two years.",
    "A Master's degree in a related or allied field, plus three years of full-time teaching in MSU or another reputable university in the Philippines and an average TER of at least Very Satisfactory for the last two years.",
    'A Baccalaureate degree (maximum Asst. Prof. I) with five years of teaching and an average TER of Outstanding for the last two consecutive years, plus any two of five listed achievements.',
  ] },
  { rank: 'Associate Professor', count: 4 },
  { rank: 'Full Professor', count: 3 },
  { rank: 'Research/College Professor', count: 2 },
  { rank: 'University Professor', count: 2 },
];
const CHECKS = ['Status check', 'Minimum 2 years', 'Minimum 3 units', '3 routes', 'Document check'];

function cycles(ay) {
  const y = Number(String(ay).match(/\d{4}/)?.[0] || 2026);
  return [`AY ${y}–${y + 1} promotion cycle`, `AY ${y + 1}–${y + 2} promotion cycle`];
}

// Right-hand "Save this change" panel shared by every editor (Figma E01, 02, 08).
function SavePanel({ meta, setMeta, err, ay, onCancel, onSave, disabled }) {
  return (
    <Card title="Save this change">
      <p className="small muted">A short reason is needed so the change can be explained later.</p>
      <Textarea label="Reason for the change *" placeholder="Why is this value changing?" value={meta.reason} error={err} onChange={(e) => setMeta({ ...meta, reason: e.target.value })} />
      <Select label="Takes effect from" value={meta.from} onChange={(e) => setMeta({ ...meta, from: e.target.value })} options={cycles(ay)} hint="Applications already in review keep the rules they started with." />
      <Input label="Reference (optional)" placeholder="e.g. BOR Res. No. ___" value={meta.ref} onChange={(e) => setMeta({ ...meta, ref: e.target.value })} />
      <div className="row"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button disabled={disabled} onClick={onSave}>Save changes</Button></div>
      <p className="small muted">Saving records the before and after values in the Security Log automatically.</p>
    </Card>
  );
}

function Docs({ list, setList }) {
  const [adding, setAdding] = useState('');
  return (
    <div className="stack">
      <p className="cfp-label">Supporting documents required</p>
      <div className="chips">{list.map((x) => <span key={x} className="chip">{x} <button type="button" className="chip-x" aria-label={`Remove ${x}`} onClick={() => setList(list.filter((y) => y !== x))}>×</button></span>)}</div>
      <div className="row">
        <input className="filter-input" placeholder="e.g. Service record" aria-label="Document type" value={adding} onChange={(e) => setAdding(e.target.value)} />
        <button type="button" className="link-plain small cfp-add" onClick={() => { const v = adding.trim(); if (v && !list.includes(v)) setList([...list, v]); setAdding(''); }}>+ Add document type</button>
      </div>
    </div>
  );
}

// Figma E01–E13: edit or add one requirement of a category.
function EditRequirement({ criterion, t, onDone, onCancel }) {
  const { state, actions } = useStore();
  const cat = [...CRITERIA, ...(state.setup.categories || [])].find((c) => c.key === criterion);
  const [f, setF] = useState({ label: t?.label || '', points: t ? String(t.points) : '', docs: t?.docs || [] });
  const [meta, setMeta] = useState({ reason: '', from: cycles(state.cycle.ay)[0], ref: '' });
  const [errs, setErrs] = useState({});
  const [ask, setAsk] = useState(false);
  const changed = !t || f.label !== t.label || String(t.points) !== f.points || JSON.stringify(f.docs) !== JSON.stringify(t.docs || []);
  function save() {
    const er = {};
    const pts = Number(f.points);
    if (!f.label.trim()) er.label = 'Enter a name for the requirement.';
    else if ((state.setup.types[criterion] || []).some((x) => x.id !== t?.id && x.label.toLowerCase() === f.label.trim().toLowerCase())) er.label = 'This category already has a requirement with that name.';
    if (f.points === '' || Number.isNaN(pts) || pts < 0) er.points = 'Enter a number, 0 or more.';
    if (!meta.reason.trim()) er.reason = 'Enter a reason for the change.';
    setErrs(er);
    if (!Object.keys(er).length) setAsk(true);
  }
  return (
    <>
      <button type="button" className="link-plain small cfp-add" onClick={onCancel}>‹ {cat.label}</button>
      <h1 className="ev-title">{t ? 'Edit requirement' : 'Add requirement'}</h1>
      <p className="muted">{cat.label}{t ? ` · ${t.label}` : ''}</p>
      <div className="cycle-grid">
        <Card title="Requirement">
          <div className="cfp-2">
            <Input label="Credential category" value={cat.label} disabled />
            <Input label="Raw points" inputMode="decimal" value={f.points} error={errs.points} onChange={(e) => setF({ ...f, points: e.target.value })} />
          </div>
          <Input label="Requirement name" value={f.label} error={errs.label} onChange={(e) => setF({ ...f, label: e.target.value })} />
          <Docs list={f.docs} setList={(docs) => setF({ ...f, docs })} />
          <div className="cfp-detail small">Preview. One credential of this type earns <strong>{Number(f.points || 0).toFixed(3)} raw points</strong> before the category weight.</div>
        </Card>
        <SavePanel meta={meta} setMeta={(m) => { setMeta(m); setErrs({ ...errs, reason: '' }); }} err={errs.reason} ay={state.cycle.ay} onCancel={onCancel} onSave={save} disabled={!changed} />
      </div>
      {ask && (
        <Modal title={t ? `Save changes to ${t.label}?` : 'Add this requirement?'} onClose={() => setAsk(false)} actions={<><Button variant="secondary" onClick={() => setAsk(false)}>Cancel</Button><Button onClick={() => { actions.saveRequirement(criterion, { id: t?.id, label: f.label.trim(), points: Number(f.points), docs: f.docs }, { reason: meta.reason.trim(), from: meta.from, ref: meta.ref.trim() }); setAsk(false); onDone(t ? 'Requirement saved' : 'Requirement added', `${f.label.trim()} was ${t ? 'saved' : 'added'} with ${Number(f.points)} raw points. It applies from the ${meta.from}. The change is recorded in the Security Log.`); }}>{t ? 'Save changes' : 'Add requirement'}</Button></>}>
          <p className="small">{cat.label} · {f.label.trim()} · {Number(f.points)} raw points</p>
          <p className="small muted">Applies from the {meta.from}. Applications already in review keep the rules they started with.</p>
        </Modal>
      )}
    </>
  );
}

function RetireDialog({ cat, t, ay, onClose, onSave }) {
  const [meta, setMeta] = useState({ reason: '', from: cycles(ay)[0], ref: '' });
  const [err, setErr] = useState('');
  const restoring = t.retired;
  return (
    <Modal title={restoring ? 'Restore this requirement?' : 'Retire this requirement?'} onClose={onClose} actions={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => { if (!meta.reason.trim()) return setErr('Enter a reason.'); onSave({ reason: meta.reason.trim(), from: meta.from, ref: meta.ref.trim() }); }}>{restoring ? 'Restore requirement' : 'Retire requirement'}</Button></>}>
      <div className="cfp-detail small"><strong>{t.label}</strong><br />{cat}{restoring && t.retiredInfo?.from ? ` · Retired from ${t.retiredInfo.from.replace(' promotion cycle', '')}` : ''}</div>
      <ul className="small">
        {restoring ? <><li>It comes back with the values it had when it was retired.</li><li>It appears in new applications from the cycle you choose.</li></>
          : <><li>It won&apos;t appear in new applications from the cycle you choose.</li><li>Applications already in review keep it, and past results don&apos;t change.</li><li>It isn&apos;t deleted. You can restore it later.</li></>}
      </ul>
      <Textarea label="Reason *" placeholder={restoring ? 'e.g. Retired by mistake' : 'e.g. No longer counted under the revised guidelines'} value={meta.reason} error={err} onChange={(e) => { setMeta({ ...meta, reason: e.target.value }); setErr(''); }} />
      <Select label="Takes effect from" value={meta.from} onChange={(e) => setMeta({ ...meta, from: e.target.value })} options={cycles(ay)} hint="Applications already in review keep the rules they started with." />
      <Input label="Reference (optional)" placeholder="e.g. BOR Res. No. ___" value={meta.ref} onChange={(e) => setMeta({ ...meta, ref: e.target.value })} />
    </Modal>
  );
}

// Figma C1–C7: one credential category with its weights and requirements.
function Category({ criterion, onBack }) {
  const { state, actions } = useStore();
  const [showRetired, setShowRetired] = useState(true);
  const [edit, setEdit] = useState(null);
  const [retire, setRetire] = useState(null);
  const [done, setDone] = useState(null);
  const cat = [...CRITERIA, ...(state.setup.categories || [])].find((c) => c.key === criterion);
  const list = state.setup.types[criterion] || [];
  const active = list.filter((t) => !t.retired);
  const retired = list.filter((t) => t.retired);
  const finish = (title, text) => { setEdit(null); setDone({ title, text }); };
  if (edit) return <EditRequirement criterion={criterion} t={edit.t} onCancel={() => setEdit(null)} onDone={finish} />;
  return (
    <>
      <button type="button" className="link-plain small cfp-add" onClick={onBack}>‹ Rank &amp; Points Setup</button>
      <h1 className="ev-title">{cat.label}</h1>
      <p className="muted">{active.length} active requirement{active.length === 1 ? '' : 's'}</p>
      <Card title="Weight by rank" action={<span className="small muted">Edited in Rank tables</span>}>
        <div className="grid grid-4">{WEIGHTED_RANKS.map((r) => <div key={r} className="stat"><div className="stat-label">{r}</div><div className="stat-value">{Number(state.setup.weights[r][criterion]) ? Number(state.setup.weights[r][criterion]).toFixed(1) : '–'}</div></div>)}</div>
      </Card>
      <Card title="Requirements" action={<span className="row"><label className="cb"><input type="checkbox" checked={showRetired} onChange={(e) => setShowRetired(e.target.checked)} /><span className="box"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.6 2.6L10 3.4" /></svg></span><span className="small">Show retired ({retired.length})</span></label><Button size="sm" onClick={() => setEdit({})}>Add requirement</Button></span>}>
        {list.length === 0 && <p className="small muted">No requirements yet.</p>}
        {[...active, ...(showRetired ? retired : [])].map((t) => (
          <div key={t.id} className={`cred-item${t.retired ? ' retired' : ''}`}>
            <div className="row-between">
              <span><strong className="small">{t.label}</strong>{t.retired && <> <Badge tone="gray">Retired{t.retiredInfo?.from ? ` from ${t.retiredInfo.from.replace(' promotion cycle', '')}` : ''}</Badge></>}<br /><span className="small muted">{t.points} raw points{t.docs?.length ? ` · ${t.docs.join(', ')}` : ''}</span></span>
              <span className="row">
                {!t.retired && <Button size="sm" variant="secondary" onClick={() => setEdit({ t })}>Edit</Button>}
                <Button size="sm" variant={t.retired ? 'secondary' : 'ghost'} onClick={() => setRetire(t)}>{t.retired ? 'Restore' : 'Retire'}</Button>
              </span>
            </div>
            {t.retired && t.retiredInfo && <p className="small muted">Retired {fmtDate(t.retiredInfo.at)}{t.retiredInfo.reason ? ` · Reason: ${t.retiredInfo.reason}` : ''}{t.retiredInfo.from && !t.retiredInfo.from.startsWith(state.cycle.ay) ? ` · Still applies to ${state.cycle.ay}` : ''}</p>}
          </div>
        ))}
      </Card>
      {retire && <RetireDialog cat={cat.label} t={retire} ay={state.cycle.ay} onClose={() => setRetire(null)} onSave={(meta) => { actions.setRequirementRetired(criterion, retire.id, !retire.retired, meta); setDone(retire.retired ? { title: 'Requirement restored', text: `${retire.label} comes back from the ${meta.from}. The change is recorded in the Security Log.` } : { title: 'Requirement retired', text: `${retire.label} won't appear in new applications from the ${meta.from}. Past records keep it, and you can restore it any time. The change is recorded in the Security Log.` }); setRetire(null); }} />}
      {done && <Notice title={done.title} label="Done" onClose={() => setDone(null)}>{done.text}</Notice>}
    </>
  );
}

function Categories({ onOpen }) {
  const { state } = useStore();
  const [allW, setAllW] = useState(null);
  return (
    <>
      <div className="table-wrap soft wrap"><table>
        <thead><tr><th>Category</th><th className="num">Weight · Associate Professor</th><th>Requirements</th><th></th></tr></thead>
        <tbody>{[...CRITERIA, ...(state.setup.categories || [])].map((c) => {
          const n = (state.setup.types[c.key] || []).filter((t) => !t.retired).length;
          return (
            <tr key={c.key}>
              <td><strong>{c.label}</strong>{c.from && <> <Badge tone="blue">{c.code} · from {c.from.replace(' promotion cycle', '')}</Badge></>}<br /><button type="button" className="link-plain small cfp-add" onClick={() => setAllW(c)}>View weights for all ranks</button></td>
              <td className="num">{state.setup.weights['Associate Professor'][c.key] ?? 0}</td>
              <td>{n} requirement{n === 1 ? '' : 's'}</td>
              <td><Button size="sm" variant="secondary" onClick={() => onOpen(c.key)}>Open</Button></td>
            </tr>
          );
        })}</tbody>
      </table></div>
      {allW && <Modal title={`${allW.label} · weights`} onClose={() => setAllW(null)} actions={<Button onClick={() => setAllW(null)}>Close</Button>}><dl className="kv">{Object.keys(state.setup.weights).map((r) => <div key={r}><dt>{r}</dt><dd>{state.setup.weights[r][allW.key]}</dd></div>)}</dl><p className="small muted">Edited in Rank tables.</p></Modal>}
    </>
  );
}

// Figma 02–06 / 08–11: edit a consideration or an entry option.
function EditText({ title, sub, label, value, extra, onCancel, onSave }) {
  const { state } = useStore();
  const [v, setV] = useState(value);
  const [x, setX] = useState(extra);
  const [meta, setMeta] = useState({ reason: '', from: cycles(state.cycle.ay)[0], ref: '' });
  const [err, setErr] = useState({});
  const [ask, setAsk] = useState(false);
  function save() {
    const er = {};
    if (!v.trim()) er.v = 'Enter the text.';
    if (!meta.reason.trim()) er.reason = 'Enter a reason for the change.';
    setErr(er);
    if (!Object.keys(er).length) setAsk(true);
  }
  return (
    <>
      <button type="button" className="link-plain small cfp-add" onClick={onCancel}>‹ Eligibility requirements</button>
      <h1 className="ev-title">{title}</h1>
      <p className="muted">{sub}</p>
      <div className="cycle-grid">
        <Card title={label}>
          <Textarea label="Description" value={v} error={err.v} onChange={(e) => setV(e.target.value)} />
          {x && <Select label="Check type" value={x.check} options={CHECKS} onChange={(e) => setX({ ...x, check: e.target.value })} />}
          {x && <Docs list={x.docs} setList={(docs) => setX({ ...x, docs })} />}
        </Card>
        <SavePanel meta={meta} setMeta={(m) => { setMeta(m); setErr({ ...err, reason: '' }); }} err={err.reason} ay={state.cycle.ay} onCancel={onCancel} onSave={save} disabled={v === value && JSON.stringify(x) === JSON.stringify(extra)} />
      </div>
      {ask && <Modal title={`Save changes to ${label.toLowerCase()}?`} onClose={() => setAsk(false)} actions={<><Button variant="secondary" onClick={() => setAsk(false)}>Cancel</Button><Button onClick={() => { setAsk(false); onSave(v.trim(), x, { reason: meta.reason.trim(), from: meta.from, ref: meta.ref.trim() }); }}>Save changes</Button></>}><p className="small muted">Applications already in review keep the rules they started with.</p></Modal>}
    </>
  );
}

function Eligibility() {
  const { state, actions } = useStore();
  const cons = state.setup.considerations || CONSIDERATIONS;
  const entry = state.setup.entry || ENTRY;
  const [edit, setEdit] = useState(null);
  const [open, setOpen] = useState(null);
  const [done, setDone] = useState(null);
  const roman = (i) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][i] || String(i + 1);
  if (edit?.kind === 'con') {
    const c = edit.i === null ? { item: roman(cons.length), text: '', check: CHECKS[0], docs: [] } : cons[edit.i];
    return <EditText title={edit.i === null ? 'Add consideration' : 'Edit consideration'} sub={`Considerations for promotion · Item ${c.item}`} label={`Consideration ${c.item}`} value={c.text} extra={{ check: c.check, docs: c.docs }} onCancel={() => setEdit(null)} onSave={(text, x, meta) => {
      const list = edit.i === null ? [...cons, { item: c.item, text, ...x }] : cons.map((y, j) => (j === edit.i ? { ...y, text, ...x } : y));
      actions.saveEligibility('considerations', list, `Consideration ${c.item} ${edit.i === null ? 'added' : 'saved'}`, meta);
      setEdit(null);
      setDone({ title: edit.i === null ? 'Consideration added' : 'Consideration saved', text: `Consideration ${c.item} was ${edit.i === null ? 'added' : 'saved'}. It applies from the ${meta.from}. The change is recorded in the Security Log.` });
    }} />;
  }
  if (edit?.kind === 'opt') {
    const r = entry[open];
    const isNew = edit.i === null;
    return <EditText title={isNew ? 'Add entry option' : `Edit entry · ${r.rank} option ${edit.i + 1}`} sub={`Entry requirements · ${r.rank}`} label={`Option ${isNew ? r.options.length + 1 : edit.i + 1}`} value={isNew ? '' : r.options[edit.i]} onCancel={() => setEdit(null)} onSave={(text, x, meta) => {
      const options = isNew ? [...r.options, text] : r.options.map((y, j) => (j === edit.i ? text : y));
      actions.saveEligibility('entry', entry.map((y, j) => (j === open ? { ...y, options } : y)), `${r.rank} option ${isNew ? options.length : edit.i + 1} ${isNew ? 'added' : 'saved'}`, meta);
      setEdit(null);
      setDone({ title: isNew ? 'Option added' : 'Entry requirement saved', text: `${r.rank} option ${isNew ? options.length : edit.i + 1} was ${isNew ? 'added' : 'saved'}. It applies from the ${meta.from}. The change is recorded in the Security Log.` });
    }} />;
  }
  if (open !== null) {
    const r = entry[open];
    return (
      <>
        <button type="button" className="link-plain small cfp-add" onClick={() => setOpen(null)}>‹ Eligibility requirements</button>
        <div className="row-between"><h1 className="ev-title">{r.rank}</h1><Button onClick={() => setEdit({ kind: 'opt', i: null })}>Add option</Button></div>
        <p className="muted">Entry requirements · The applicant meets one option</p>
        {r.options.map((o, i) => <Card key={i} title={`Option ${i + 1}`} action={<Button size="sm" variant="secondary" onClick={() => setEdit({ kind: 'opt', i })}>Edit</Button>}><p className="small">{o}</p></Card>)}
        {done && <Notice title={done.title} label="Done" onClose={() => setDone(null)}>{done.text}</Notice>}
      </>
    );
  }
  return (
    <>
      <div className="row-between"><h2>Considerations for promotion</h2><Button onClick={() => setEdit({ kind: 'con', i: null })}>Add consideration</Button></div>
      {cons.map((c, i) => (
        <section key={c.item} className="card elig-row">
          <strong className="cfp-num">{c.item}</strong><strong>{c.text}</strong><span className="small">{c.check}</span><span className="small muted">{c.docs.length ? c.docs.join(' · ') : 'Per route'}</span>
          <Button size="sm" variant="secondary" onClick={() => setEdit({ kind: 'con', i })}>Edit</Button>
        </section>
      ))}
      <h2>Entry requirements <span className="small muted">(Part I, Rank Categorization)</span></h2>
      {entry.map((r, i) => {
        const n = r.options ? r.options.length : r.count;
        return (
          <section key={r.rank} className="card row-between">
            <span><strong>{r.rank}</strong><br /><span className="small muted">{n} option{n === 1 ? '' : 's'}</span></span>
            {r.options && <Button size="sm" variant="secondary" onClick={() => setOpen(i)}>Open</Button>}
          </section>
        );
      })}
      {done && <Notice title={done.title} label="Done" onClose={() => setDone(null)}>{done.text}</Notice>}
    </>
  );
}

// Figma C8: add a credential category (name, weight by rank, reason).
function AddCategory({ onBack }) {
  const { state, actions } = useStore();
  const [name, setName] = useState('');
  const [w, setW] = useState({});
  const later = cycles(state.cycle.ay).slice(1);
  const [meta, setMeta] = useState({ reason: '', from: later[0], ref: '' });
  const [errs, setErrs] = useState({});
  const [ask, setAsk] = useState(false);
  const [done, setDone] = useState('');
  const n = CRITERIA.length + (state.setup.categories || []).length;
  const code = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][n] || String(n + 1);
  const taken = [...CRITERIA, ...(state.setup.categories || [])].some((c) => c.label.toLowerCase() === name.trim().toLowerCase());
  function check() {
    const er = {};
    if (!name.trim()) er.name = 'Enter the category name.';
    else if (taken) er.name = 'A category with this name already exists.';
    for (const r of WEIGHTED_RANKS) if (w[r] && !(Number(w[r]) >= 0 && Number(w[r]) <= 1)) er[r] = 'Use a weight from 0 to 1.';
    if (!meta.reason.trim()) er.reason = 'Enter a reason for adding.';
    setErrs(er);
    if (!Object.keys(er).length) setAsk(true);
  }
  function save() {
    actions.addCategory({ label: name.trim(), code, weights: Object.fromEntries(WEIGHTED_RANKS.map((r) => [r, w[r] || 0])) }, { reason: meta.reason.trim(), from: meta.from, ref: meta.ref.trim() });
    setAsk(false);
    setDone(code);
  }
  return (
    <>
      <button type="button" className="link-plain small cfp-add" onClick={onBack}>‹ Rank &amp; Points Setup</button>
      <h1 className="ev-title">Add category</h1>
      <p className="small muted">New credential category</p>
      <div className="cycle-grid">
        <Card>
          <div className="banner banner-warn small">This changes total points for every applicant from the chosen cycle.</div>
          <h2 className="h-title">Category</h2>
          <div className="form-grid">
            <Input label="Category name" placeholder="e.g. Professional growth" value={name} error={errs.name} onChange={(e) => { setName(e.target.value); setErrs({ ...errs, name: '' }); }} />
            <Input label="Form code" value={`${code} (next)`} disabled />
          </div>
          <p className="small muted">Each requirement you add later chooses its own calculation method.</p>
          <h2 className="h-title">Weight by rank</h2>
          <p className="small muted">A rank left at 0 earns nothing from this category. Instructor and Assistant Professor have no weights.</p>
          {WEIGHTED_RANKS.map((r) => (
            <div key={r} className="row-between">
              <span>{r}</span>
              <span><input className="filter-input" style={{ width: 160 }} inputMode="decimal" aria-label={`${r} weight`} placeholder="0.0" value={w[r] || ''} onChange={(e) => { setW({ ...w, [r]: e.target.value }); setErrs({ ...errs, [r]: '' }); }} />{errs[r] && <span className="small error-text"><br />{errs[r]}</span>}</span>
            </div>
          ))}
          <p className="banner banner-info small">After saving, you can add requirements to this category.</p>
        </Card>
        <Card title="Save this change">
          <p className="small muted">A short reason is needed so the change can be explained later.</p>
          <Textarea label="Reason for adding *" placeholder="Why is this being added?" value={meta.reason} error={errs.reason} onChange={(e) => { setMeta({ ...meta, reason: e.target.value }); setErrs({ ...errs, reason: '' }); }} />
          <Select label="Takes effect from" value={meta.from} onChange={(e) => setMeta({ ...meta, from: e.target.value })} options={later} hint="Applications already in review keep the rules they started with." />
          <Input label="Reference (optional)" placeholder="e.g. BOR Res. No. ___" value={meta.ref} onChange={(e) => setMeta({ ...meta, ref: e.target.value })} />
          <div className="row"><Button variant="secondary" onClick={onBack}>Cancel</Button><Button disabled={!name.trim() || !meta.reason.trim()} onClick={check}>Add category</Button></div>
          <p className="small muted">Adding records the new category and its weights in the Security Log automatically.</p>
        </Card>
      </div>
      {ask && <Modal title="Add this category?" onClose={() => setAsk(false)} actions={<><Button variant="secondary" onClick={() => setAsk(false)}>Cancel</Button><Button onClick={save}>Add category</Button></>}>
        <p className="small"><strong>{code} · {name.trim()}</strong> starts in the {meta.from}. Applications already in review keep the rules they started with.</p>
      </Modal>}
      {done && <Notice title="Category added" label="Done" onClose={onBack}>{name.trim()} was added as {done}. Open it to add requirements. The change is recorded in the Security Log.</Notice>}
    </>
  );
}

export function Setup() {
  const { state } = useStore();
  const [tab, setTab] = useState('cat');
  // Figma C1: setup changes saved for a later cycle.
  const later = state.security.filter((x) => x.detail?.from && !x.detail.from.includes(state.cycle.ay));
  const next = later[0]?.detail.from;
  const pending = later.filter((x) => x.detail.from === next).length;
  const [cat, setCat] = useState(null);
  const tabs = [{ value: 'cat', label: 'Credential categories' }, { value: 'elig', label: 'Eligibility requirements' }, { value: 'rank', label: 'Rank tables' }];
  if (tab === 'cat' && cat === 'new') return <AddCategory onBack={() => setCat(null)} />;
  if (tab === 'cat' && cat) return <Category criterion={cat} onBack={() => setCat(null)} />;
  return (
    <>
      <div className="row-between"><p className="muted">Scoring rules, eligibility requirements and rank tables.</p>{tab === 'cat' && <Button onClick={() => setCat('new')}>Add category</Button>}</div>
      {pending > 0 && <div className="banner banner-info row-between"><span><strong>{pending} change{pending > 1 ? 's' : ''}</strong> take{pending > 1 ? '' : 's'} effect in the {next}.</span><Link className="link-plain" to="/admin/security">View in Security Log ›</Link></div>}
      <div className="tabs-line" role="tablist">
        {tabs.map((t) => <button key={t.value} type="button" role="tab" aria-selected={tab === t.value} className={tab === t.value ? 'active' : ''} onClick={() => { setTab(t.value); setCat(null); }}>{t.label}</button>)}
      </div>
      {tab === 'cat' ? <Categories onOpen={setCat} /> : tab === 'elig' ? <Eligibility /> : <RankTables />}
    </>
  );
}