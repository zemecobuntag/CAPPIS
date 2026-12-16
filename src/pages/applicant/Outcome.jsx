import { useState } from 'react';
import { Badge, Banner, Button, Card, Confirm, Empty, KV, Notice, PageHeader, Textarea, validateFile } from '../../components/ui.jsx';
import { downloadCsv, fmtDate, isPast } from '../../lib/format.js';
import { Icon } from '../../components/icons.jsx';
import { useMine, PAST_EVALUATION } from './shared.jsx';
import { BOR, DELIB } from '../../data/outcomes.js';
import { statusOf } from '../../data/mock.js';
import { CRITERIA, computePoints, fmt, sumRaw } from '../../lib/points.js';

// A20/A21 · Final revisions after deliberation. HRMD writes one revision per line.
const daysLeft = (iso) => Math.max(0, Math.ceil((new Date(`${iso}T23:59:59`) - new Date()) / 86400000));

export function Revisions() {
  const { state, actions, applicant, journey } = useMine();
  const delib = state.deliberation[applicant.id];
  const saved = journey.revision;
  const [files, setFiles] = useState(saved?.files || {});
  const [note, setNote] = useState(saved?.note || '');
  const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState('');
  const deadlineIso = delib?.revisionDeadline || state.cycle.revisionDeadline;
  const deadline = `${fmtDate(deadlineIso)}, 5:00 PM`;
  const closed = isPast(deadlineIso);
  const items = (delib?.corrections || '').split('\n').map((t) => t.replace(/^\s*([-•*]|\d+[.)])\s*/, '').trim()).filter(Boolean);
  const ready = items.filter((_, i) => files[i]).length;
  const status = closed ? 'Revision closed' : statusOf(applicant, state);
  const activity = state.activity.filter((a) => a.text.includes(applicant.name)).slice(0, 3);

  function pick(i) {
    return (e) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f) return;
      const m = validateFile(f);
      setErr(m);
      if (!m) setFiles({ ...files, [i]: { name: f.name, size: f.size } });
    };
  }
  function itemState(i) {
    if (saved?.submitted && files[i] && files[i] === saved.files[i]) return ['Submitted', 'green'];
    if (closed) return ['Not submitted', 'gray'];
    return files[i] ? ['Ready', 'green'] : ['To do', 'gray'];
  }

  return (
    <>
      <PageHeader title="Final revisions after deliberation" sub={delib ? `The committee deliberated on your application on ${fmtDate(state.cycle.deliberation)}` : undefined} actions={delib && <Badge tone={closed ? 'red' : 'blue'}>{status}</Badge>} />
      {!delib ? (
        <Empty title="Final revisions are not open yet">They open after HRMD records the deliberation outcome ({fmtDate(state.cycle.deliberation)}).</Empty>
      ) : items.length === 0 ? (
        <Empty title="No revisions requested">The committee did not ask for any final revisions.</Empty>
      ) : (
        <>
          {closed ? (
            <Banner tone="error" title="Final revisions are closed">The revision deadline was {deadline}, and late revisions are not accepted. Your application goes to the BOR as deliberated.</Banner>
          ) : (
            <Banner title={`You can submit final revisions until ${deadline} · ${daysLeft(deadlineIso)} days left`}>Submit only the revisions the committee asked for. Each one is recorded in the Process Activity Log.</Banner>
          )}
          <div className="journey">
            <Card title="Revisions requested by the committee">
              <p className="small muted">From the deliberation on {fmtDate(state.cycle.deliberation)}</p>
              {items.map((text, i) => {
                const [label, tone] = itemState(i);
                return (
                  <div className="rev-item" key={i}>
                    <div className="row-between">
                      <strong>Revision {i + 1} of {items.length}</strong>
                      <Badge tone={tone}>{label}</Badge>
                    </div>
                    <p className="quote">&quot;{text}&quot;</p>
                    <div className="doc-row">
                      <div className="item-main">
                        {files[i] ? <p className="small link">Attached: {files[i].name}</p> : <p className="small muted">No file yet</p>}
                      </div>
                      <label className={`btn btn-secondary btn-sm${closed ? ' disabled' : ''}`} aria-disabled={closed}>
                        {files[i] ? 'Replace' : 'Upload file'}
                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={pick(i)} disabled={closed} hidden />
                      </label>
                    </div>
                  </div>
                );
              })}
              {err && <p className="small error-text">{err}</p>}
              <Textarea label="Note to the committee (optional)" placeholder="Add context for your revisions" rows={2} value={note} onChange={(e) => setNote(e.target.value)} disabled={closed} />
            </Card>
            <aside className="stack">
              <Card title="Submit final revisions">
                <KV items={[
                  ['Revision deadline', deadline],
                  ['Ready', `${ready} of ${items.length}`],
                  ['Status', <Badge key="s" tone={closed ? 'red' : 'blue'}>{closed ? 'Closed' : status}</Badge>],
                ]} />
                <div className="stack">
                  <Button onClick={() => (ready ? setConfirm(true) : setErr('Upload at least one revised file to submit.'))} disabled={closed}>Submit final revisions</Button>
                  <Button variant="secondary" onClick={() => { actions.saveRevision(applicant.id, files, note.trim(), false); setMsg('Draft saved'); }} disabled={closed}>Save draft</Button>
                </div>
                <p className="small muted">{closed ? 'Submitting is turned off after the revision deadline.' : 'You can submit more than once before the deadline.'}</p>
              </Card>
              <Card title="Process Activity Log">
                {activity.length === 0 ? <p className="muted">No activity yet.</p> : (
                  <ul className="activity">
                    {activity.map((a) => <li key={a.id}>{a.text}<br /><span className="small muted">{a.at}</span></li>)}
                  </ul>
                )}
              </Card>
            </aside>
          </div>
        </>
      )}
      {confirm && (
        <Confirm title="Submit final revisions?" confirmLabel="Submit" onCancel={() => setConfirm(false)} onConfirm={() => { actions.saveRevision(applicant.id, files, note.trim(), true); setConfirm(false); setMsg('Final revisions submitted'); }}>
          {ready} of {items.length} revisions will be sent to HRMD. You can submit again before {deadline}.
        </Confirm>
      )}
      {msg && <Notice title={msg} onClose={() => setMsg('')}>{msg === 'Draft saved' ? 'Your draft is not submitted yet.' : 'HRMD can see your revised files.'}</Notice>}
    </>
  );
}

// A22 · Outcome of the application
const ROMAN = ['I.', 'II.', 'III.', 'IV.', 'V.', 'VI.', 'VII.'];

export function Outcome() {
  const { state, applicant, journey } = useMine();
  const d = state.deliberation[applicant.id];
  const b = state.bor[applicant.id];
  const status = statusOf(applicant, state);
  const pts = journey.credentials.length ? computePoints(sumRaw(journey.credentials), applicant.appliedRank, state.setup) : null;
  const total = pts ? pts.total : applicant.points;
  const approved = b?.decision === BOR.YES;
  const history = state.activity.filter((a) => a.text.includes(applicant.name));
  return (
    <>
      <PageHeader title="Outcome of your application" sub={`${state.cycle.ay} promotion cycle · Status: ${status}`} actions={<Badge tone={b ? (approved ? 'green' : 'red') : d ? 'blue' : 'gray'}>{status}</Badge>} />
      {!d ? (
        <Empty title="No outcome yet">Your outcome appears here after the deliberation on {fmtDate(state.cycle.deliberation)}.</Empty>
      ) : (
        <>
          {b ? (
            <Banner tone={approved ? 'success' : 'error'} title={approved ? `Congratulations. The Board of Regents approved your promotion to ${applicant.appliedRank}.` : `The Board of Regents did not approve your promotion to ${applicant.appliedRank}.`}>
              BOR Resolution {b.number} · {approved ? 'Approved' : 'Decided'} {fmtDate(b.date)}.{b.note ? ` ${b.note}` : ''}
            </Banner>
          ) : (
            <Banner title={`Deliberation outcome: ${d.outcome}`}>{d.outcome === DELIB.REC ? 'The BOR decision will appear here once HRMD records it.' : d.remarks || 'HRMD recorded the committee\'s decision.'}</Banner>
          )}
          <div className="journey">
            <Card title="Final points">
              <p className="small muted">CAPP Form 2 · {applicant.appliedRank}</p>
              {pts ? (
                <div className="table-wrap"><table>
                  <thead><tr><th></th><th>Evaluation criteria</th><th className="num">Total raw</th><th className="num">Weight</th><th className="num">Weighted</th></tr></thead>
                  <tbody>
                    {pts.rows.map((r, i) => <tr key={r.key}><td>{ROMAN[i]}</td><td>{r.label}</td><td className="num">{fmt(r.raw)}</td><td className="num">{r.weight}</td><td className="num">{fmt(r.weighted)}</td></tr>)}
                    <tr><td></td><td colSpan="3">Sub-total</td><td className="num">{fmt(pts.subtotal)}</td></tr>
                    <tr><td></td><td colSpan="3">Add (base points)</td><td className="num">{fmt(pts.base)}</td></tr>
                    <tr className="total"><td></td><td colSpan="3">TOTAL (rounded: {Math.round(total)})</td><td className="num">{fmt(total)}</td></tr>
                  </tbody>
                </table></div>
              ) : <KV items={[['Total points', fmt(total)]]} />}
            </Card>
            <aside className="stack">
              <Card title={approved ? 'Your new rank' : 'Rank applied for'}>
                <p className="rank-big">{applicant.appliedRank}</p>
                <KV items={[
                  ['Previous rank', applicant.rank],
                  ['Points', String(Math.round(total))],
                  ['CAPP deliberation', d.outcome],
                  ...(b ? [['BOR resolution', b.number], ['Resolution date', fmtDate(b.date)]] : []),
                ]} />
              </Card>
              {b && (
                // Figma A22 "Documents": the evaluation forms and the BOR decision as files for the applicant's records.
                <Card title="Documents">
                  <p className="small muted">Download for your records</p>
                  <div className="stack">
                    <Button variant="secondary" className="btn-wrap" onClick={() => downloadCsv(`CAPP_Form2_${applicant.name.replace(/\W+/g, '')}.csv`, [
                      ['CAPP Form 2 · Evaluation summary', applicant.name, applicant.appliedRank],
                      ['', 'Evaluation criteria', 'Total raw', 'Weight', 'Weighted'],
                      ...(pts ? pts.rows.map((r, i) => [ROMAN[i], r.label, fmt(r.raw), r.weight, fmt(r.weighted)]) : []),
                      ['', 'TOTAL', '', '', fmt(total)],
                    ])}>Download CAPP Form 2 · Evaluation summary</Button>
                    <Button variant="secondary" className="btn-wrap" onClick={() => downloadCsv(`CAPP_Form3_${applicant.name.replace(/\W+/g, '')}.csv`, [
                      ['CAPP Form 3 · Evaluation details', applicant.name, applicant.appliedRank],
                      ['Criterion', 'Credential', 'Type', 'Raw points', 'Reused'],
                      ...journey.credentials.map((c) => [CRITERIA.find((k) => k.key === c.criterion)?.label, c.title, c.type || '', fmt(c.points), c.reused ? 'Yes' : 'No']),
                    ])}>Download CAPP Form 3 · Evaluation details</Button>
                    <Button variant="secondary" className="btn-wrap" onClick={() => downloadCsv(`BOR_Resolution_${String(b.number).replace(/\W+/g, '_')}.csv`, [
                      ['BOR resolution', 'Decision', 'Date', 'Applicant', 'Rank', 'Note'],
                      [b.number, b.decision, fmtDate(b.date), applicant.name, applicant.appliedRank, b.note || ''],
                    ])}>Download {b.number}</Button>
                  </div>
                  {approved && <p className="small muted">Your approved credentials are now in Credential History, so you can reuse them next cycle.</p>}
                </Card>
              )}
            </aside>
          </div>
          <Card title="How it was decided">
            {history.length === 0 ? <p className="muted">No activity yet.</p> : (
              <div className="table-wrap wrap"><table>
                <thead><tr><th>Date</th><th>What happened</th></tr></thead>
                <tbody>{history.map((h) => <tr key={h.id}><td>{h.at}</td><td>{h.text}</td></tr>)}</tbody>
              </table></div>
            )}
          </Card>
        </>
      )}
    </>
  );
}

export function Notifications() {
  const { state, actions, applicant } = useMine();
  const notes = state.notifications[applicant.id] || [];
  return (
    <>
      <PageHeader title="Notifications" actions={notes.some((n) => !n.read) && <Button variant="secondary" onClick={() => actions.markRead(applicant.id)}>Mark all as read</Button>} />
      {notes.length === 0 ? (
        <Empty title="No notifications">Updates about your application show up here.</Empty>
      ) : (
        <div className="list">
          {notes.map((n) => (
            <div className="item" key={n.id}>
              <div className="item-main"><p>{n.text}</p><p className="small muted">{n.at}</p></div>
              {!n.read && <Badge tone="yellow">New</Badge>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

// A23 · Credential History (view-only). Teaching efficiency is per semester, so it is never listed.
export function CredentialHistory() {
  const { state, applicant, journey } = useMine();
  const b = state.bor[applicant.id];
  const reusedNow = journey.credentials.filter((c) => c.reused).length;
  const groups = [
    b?.decision === BOR.YES && {
      ay: state.cycle.ay, rank: applicant.appliedRank, number: b.number, date: b.date, note: 'Latest, used for your next reuse',
      items: journey.credentials.filter((c) => !c.reused),
    },
    { ...PAST_EVALUATION, note: reusedNow ? `${reusedNow} reused in ${state.cycle.ay}` : '' },
  ].filter(Boolean).map((g) => ({ ...g, items: g.items.filter((c) => c.criterion !== 'teaching') }));
  const section = (k) => CRITERIA.findIndex((c) => c.key === k);
  const formFile = (g) => `BOR_Form_Res${g.number.match(/\d+/)?.[0] ?? ''}_${g.ay.match(/\d{4}/)[0]}.pdf`;
  function downloadAll() {
    downloadCsv('cappis-credential-history.csv', [
      ['Evaluation', 'Rank', 'BOR resolution', 'Type of credential', 'Credential', 'Raw points'],
      ...groups.flatMap((g) => g.items.map((c) => [g.ay, g.rank, g.number, CRITERIA[section(c.criterion)]?.label, c.title, fmt(c.points)])),
    ]);
  }
  return (
    <>
      <PageHeader title="Credential History" sub="Credentials the BOR approved, grouped by evaluation. This page is view-only." actions={<Button variant="secondary" onClick={downloadAll}>Download all</Button>} />
      <Banner title="One BOR-approved form covers a whole evaluation.">To reuse, go to My Promotion Journey › Credentials and click &quot;Reuse previous credentials&quot;. Attach the form once, then pick which of its credentials to bring in.</Banner>
      {groups.map((g) => (
        <Card key={g.ay} title={<>{g.ay} <Badge tone="blue">{g.rank}</Badge></>}>
          <div className="row-between">
            <p className="small muted">BOR Res. {g.number} · Date evaluated {fmtDate(g.date)} · {g.items.length} credential{g.items.length === 1 ? '' : 's'}{g.note ? ` · ${g.note}` : ''}</p>
            <div className="form-file"><Icon name="clipboard-check" className="" /><div><strong className="small">BOR-approved form</strong><br /><span className="small muted">{formFile(g)}</span></div><Badge tone="green">Form on file</Badge></div>
          </div>
          <div className="table-wrap wrap"><table>
            <thead><tr><th>Type of credential</th><th>Credential</th><th className="num">Raw points</th></tr></thead>
            <tbody>
              {g.items.map((c) => (
                <tr key={c.id || c.reuseId}>
                  <td>{ROMAN[section(c.criterion)]} {CRITERIA[section(c.criterion)]?.label}</td>
                  <td><strong>{c.title}</strong>{(c.type || c.date) && <><br /><span className="small muted">{[c.type, fmtDate(c.date)].filter(Boolean).join(' · ')}</span></>}</td>
                  <td className="num">{fmt(c.points)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </Card>
      ))}
      <p className="small muted">Teaching efficiency ratings are not listed because they are per semester and can&apos;t be reused.</p>
    </>
  );
}