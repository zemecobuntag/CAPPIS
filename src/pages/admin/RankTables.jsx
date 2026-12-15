import { useState } from 'react';
import { useStore } from '../../store.jsx';
import { Button, Card, Confirm, Input, Notice, Select, Textarea } from '../../components/ui.jsx';
import { CRITERIA, RANK_NAMES, WEIGHTED_RANKS } from '../../lib/points.js';

const LEVELS = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const CYCLES = ['AY 2027–2028 promotion cycle', 'AY 2028–2029 promotion cycle'];
const dash = (v) => (v === null || v === undefined || v === '' ? '–' : String(v));
const wDash = (v) => (Number(v) === 0 ? '–' : Number.isInteger(Number(v)) ? Number(v).toFixed(1) : String(v));
// A dash, a minus sign or an empty box all mean "not used".
const isBlank = (v) => ['', '-', '–', '—'].includes(String(v).trim());

function ReadTable({ head, rows, firstLabel }) {
  return (
    <div className="table-wrap plain">
      <table>
        <thead><tr><th>{firstLabel}</th>{head.map((h) => <th key={h} className="num">{h}</th>)}</tr></thead>
        <tbody>{rows.map(([name, ...cells]) => <tr key={name}><td><strong>{name}</strong></td>{cells.map((c, i) => <td key={i} className="num">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function Overview({ setup, onEdit }) {
  return (
    <>
      <div className="formula"><strong>Total points</strong> = Σ (weight × raw points) + base points</div>
      <Card>
        <div className="row-between"><div><h2>Weights</h2><p className="small muted">Table 2 · Applied to each category's raw points</p></div><Button variant="secondary" onClick={() => onEdit('weights')}>Edit</Button></div>
        <ReadTable firstLabel="Category" head={WEIGHTED_RANKS} rows={CRITERIA.map((c) => [c.label, ...WEIGHTED_RANKS.map((r) => wDash(setup.weights[r][c.key]))])} />
      </Card>
      <Card>
        <div className="row-between"><div><h2>Base points</h2><p className="small muted">Table 3 · Added to the weighted total</p></div><Button variant="secondary" onClick={() => onEdit('base')}>Edit</Button></div>
        <ReadTable firstLabel="Rank" head={['Base points']} rows={RANK_NAMES.map((r) => [r, setup.base[r]])} />
      </Card>
      <Card>
        <div className="row-between"><div><h2>Points needed for each rank</h2><p className="small muted">Total points that place an applicant at each rank and level</p></div><Button variant="secondary" onClick={() => onEdit('levels')}>Edit</Button></div>
        <ReadTable firstLabel="Rank" head={LEVELS.map((l) => `Level ${l}`)} rows={RANK_NAMES.map((r) => [r, ...LEVELS.map((_, i) => dash(setup.levels[r][i]))])} />
      </Card>
    </>
  );
}

const TITLES = {
  weights: { h: 'Edit weights', sub: 'Rank tables · Table 2', card: 'Weights', confirm: 'Save the new weights?', done: 'Weights saved' },
  base: { h: 'Edit base points', sub: 'Rank tables · Table 3', card: 'Base points', confirm: 'Save the new base points?', done: 'Base points saved' },
  levels: { h: 'Edit points for each rank', sub: 'Rank tables · Rank scheme', card: 'Points needed for each rank', confirm: 'Save the new points for each rank?', done: 'Points for each rank saved' },
};

function initialValues(kind, setup) {
  if (kind === 'weights') return Object.fromEntries(WEIGHTED_RANKS.map((r) => [r, Object.fromEntries(CRITERIA.map((c) => [c.key, wDash(setup.weights[r][c.key])]))]));
  if (kind === 'base') return Object.fromEntries(RANK_NAMES.map((r) => [r, String(setup.base[r])]));
  return Object.fromEntries(RANK_NAMES.map((r) => [r, LEVELS.map((_, i) => dash(setup.levels[r][i]))]));
}

const num = (v) => Number(String(v).trim());
const bad = (v) => Number.isNaN(num(v)) || num(v) < 0;

function validate(kind, v) {
  const er = {};
  if (kind === 'weights') {
    for (const r of WEIGHTED_RANKS) for (const c of CRITERIA) {
      const x = v[r][c.key];
      if (!isBlank(x) && bad(x)) er[`${r}|${c.key}`] = 'Enter a number, 0 or more, or a dash.';
    }
  } else if (kind === 'base') {
    for (const r of RANK_NAMES.slice(2)) if (v[r].trim() === '' || bad(v[r])) er[r] = 'Enter a number, 0 or more.';
  } else {
    for (const r of RANK_NAMES) {
      let prev = null;
      let ended = false;
      v[r].forEach((x, i) => {
        if (isBlank(x)) { ended = true; return; }
        if (bad(x)) { er[`${r}|${i}`] = 'Enter a number, 0 or more, or a dash.'; return; }
        if (ended) er[`${r}|${i}`] = 'A level cannot come after a dash.';
        else if (prev !== null && num(x) <= prev) er[`${r}|${i}`] = 'Points must rise from one level to the next.';
        prev = num(x);
      });
      if (isBlank(v[r][0]) && !er[`${r}|0`]) er[`${r}|0`] = 'Level I needs a value.';
    }
  }
  return er;
}

function toStore(kind, v) {
  if (kind === 'weights') return Object.fromEntries(WEIGHTED_RANKS.map((r) => [r, Object.fromEntries(CRITERIA.map((c) => [c.key, isBlank(v[r][c.key]) ? 0 : num(v[r][c.key])]))]));
  if (kind === 'base') return Object.fromEntries(RANK_NAMES.map((r) => [r, num(v[r])]));
  return Object.fromEntries(RANK_NAMES.map((r) => [r, v[r].map((x) => (isBlank(x) ? null : num(x)))]));
}

function Cell({ value, error, label, onChange, disabled }) {
  return <input className="cell" aria-label={label} aria-invalid={!!error} title={error} inputMode="decimal" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />;
}

function EditPage({ kind, setup, onBack, onSaved }) {
  const { actions } = useStore();
  const t = TITLES[kind];
  const [v, setV] = useState(() => initialValues(kind, setup));
  const [reason, setReason] = useState('');
  const [takesEffect, setTakesEffect] = useState(CYCLES[0]);
  const [reference, setReference] = useState('');
  const [errs, setErrs] = useState({});
  const [confirming, setConfirming] = useState(false);
  const set = (key, val) => setV((p) => (kind === 'levels' ? { ...p, [key[0]]: p[key[0]].map((x, i) => (i === key[1] ? val : x)) } : kind === 'base' ? { ...p, [key]: val } : { ...p, [key[0]]: { ...p[key[0]], [key[1]]: val } }));

  function submit() {
    const er = validate(kind, v);
    setErrs(er);
    if (!Object.keys(er).length) setConfirming(true);
  }
  function save() {
    actions.saveRankTable(kind, toStore(kind, v), { reason: reason.trim(), takesEffect, reference: reference.trim() });
    onSaved({ title: t.done, text: `Setup v${setup.version + 1} takes effect from the ${takesEffect}. The change is recorded in the Security Log.` });
  }
  const errList = Object.values(errs);
  return (
    <>
      <button type="button" className="back linklike" onClick={onBack}>{'‹ Rank tables'}</button>
      <div className="page-head"><div><h1>{t.h}</h1><p className="muted">{t.sub}</p></div></div>
      <div className="edit-layout">
        <Card title={t.card}>
          <div className="banner banner-warn"><div><p>This changes total points for every applicant from the chosen cycle.</p></div></div>
          {kind === 'weights' && <p className="small muted">A dash means the rank doesn't use this category.</p>}
          {kind === 'levels' && <p className="small muted">A dash means the rank has no such level. Points must rise from one level to the next.</p>}
          {errList.length > 0 && <p className="error-text" role="alert">{errList[0]}</p>}
          <div className="table-wrap plain">
            {kind === 'weights' && (
              <table className="edit">
                <thead><tr><th>Category</th>{WEIGHTED_RANKS.map((r) => <th key={r}>{r}</th>)}</tr></thead>
                <tbody>{CRITERIA.map((c) => <tr key={c.key}><td><strong>{c.label}</strong></td>{WEIGHTED_RANKS.map((r) => <td key={r}><Cell label={`${c.label}, ${r}`} value={v[r][c.key]} error={errs[`${r}|${c.key}`]} onChange={(x) => set([r, c.key], x)} /></td>)}</tr>)}</tbody>
              </table>
            )}
            {kind === 'base' && (
              <table className="edit">
                <thead><tr><th>Rank</th><th>Base points</th></tr></thead>
                <tbody>{RANK_NAMES.map((r, i) => <tr key={r}><td><strong>{r}</strong></td><td><Cell label={`Base points, ${r}`} value={v[r]} disabled={i < 2} error={errs[r]} onChange={(x) => set(r, x)} /></td></tr>)}</tbody>
              </table>
            )}
            {kind === 'levels' && (
              <table className="edit">
                <thead><tr><th>Rank</th>{LEVELS.map((l) => <th key={l}>Level {l}</th>)}</tr></thead>
                <tbody>{RANK_NAMES.map((r) => <tr key={r}><td><strong>{r}</strong></td>{LEVELS.map((l, i) => <td key={l}><Cell label={`${r}, Level ${l}`} value={v[r][i]} error={errs[`${r}|${i}`]} onChange={(x) => set([r, i], x)} /></td>)}</tr>)}</tbody>
              </table>
            )}
          </div>
          {kind === 'base' && <p className="small muted">Instructor and Assistant Professor start at 0.</p>}
        </Card>
        <Card title="Save this change">
          <p className="small muted">A short reason is needed so the change can be explained later.</p>
          <Textarea label="Reason for the change *" placeholder="Why is this value changing?" value={reason} onChange={(e) => setReason(e.target.value)} />
          <Select label="Takes effect from" options={CYCLES} value={takesEffect} onChange={(e) => setTakesEffect(e.target.value)} hint="Applications already in review keep the rules they started with." />
          <Input label="Reference (optional)" placeholder="e.g. BOR Res. No. ___" value={reference} onChange={(e) => setReference(e.target.value)} />
          <div className="row">
            <Button variant="secondary" onClick={onBack}>Cancel</Button>
            <Button disabled={!reason.trim()} onClick={submit}>Save changes</Button>
          </div>
          <p className="small muted">Saving records the before and after values in the Security Log automatically.</p>
        </Card>
      </div>
      {confirming && (
        <Confirm title={t.confirm} confirmLabel="Save changes" onCancel={() => setConfirming(false)} onConfirm={save}>
          This changes total points for every applicant from the chosen cycle. Applications already in review keep the rules they started with.
        </Confirm>
      )}
    </>
  );
}

export function RankTables() {
  const { state } = useStore();
  const [editing, setEditing] = useState(null);
  const [done, setDone] = useState(null);
  return (
    <>
      {editing
        ? <EditPage kind={editing} setup={state.setup} onBack={() => setEditing(null)} onSaved={(d) => { setEditing(null); setDone(d); }} />
        : <Overview setup={state.setup} onEdit={setEditing} />}
      {done && <Notice title={done.title} label="Done" onClose={() => setDone(null)}>{done.text}</Notice>}
    </>
  );
}