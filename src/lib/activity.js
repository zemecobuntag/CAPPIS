// Action, record affected and before → after for the Activity Log columns (Figma H6.1),
// read from the log sentences the store writes. Setup entries carry them as detail.
const RULES = [
  [/^(.+) registered as a faculty applicant\.$/, (m) => ['Registered account', m[1], 'Not registered → Active']],
  [/^(.+) submitted the COA\.$/, (m) => ['Submitted COA', m[1], 'COA: not submitted → submitted']],
  [/^(.+) submitted the CFP requirements\.$/, (m) => ['Submitted CFP requirements', m[1], 'CFP: not submitted → submitted']],
  [/^(.+) attached the BOR-approved form \(resolution (.+)\) for reused credentials\.$/, (m) => ['Attached BOR form', m[1], `BOR form: none → ${m[2]}`]],
  [/^(.+) submitted rank credentials\.$/, (m) => ['Submitted credentials', m[1], 'Credentials: draft → submitted']],
  [/^(.+) submitted final revisions\.$/, (m) => ['Submitted final revisions', m[1], 'Revisions: pending → submitted']],
  [/^(.+) saved a draft of the final revisions\.$/, (m) => ['Saved revisions draft', m[1], '—']],
  [/^(.+) marked as not verified (.+) for (.+)\.$/, (m) => ['Marked not verified', `${m[2]} of ${m[3]}`, 'Status: submitted → Not verified']],
  [/^(.+) requested a revision on (.+) for (.+)\.$/, (m) => ['Requested revision', `${m[2]} of ${m[3]}`, 'Status: submitted → Revision requested']],
  [/^(.+) recorded the CFP outcome of (.+) \((.+)\)\.$/, (m) => ['Recorded CFP outcome', m[2], `CFP: pending → ${m[3]}`]],
  [/^(.+) requested a CFP revision from (.+?)( \(COA flagged for update\))?\.$/, (m) => ['Requested CFP revision', m[2], 'CFP: pending → Revision requested']],
  [/^(.+) sent the credentials evaluation of (.+) \((\d+) items? to correct\)\.$/, (m) => ['Sent evaluation', m[2], `Items to correct: ${m[3]}`]],
  [/^(.+) confirmed the evaluation for (.+?)(?: \((.+)\))?\.$/, (m) => [`Confirmed evaluation${m[3] === 'For Revision' ? ' (for revision)' : ''}`, m[2], 'Status: In progress → Complete']],
  [/^HRMD recorded (.+) as an applicant\.$/, (m) => ['Recorded applicant', m[1], 'Not recorded → recorded']],
  [/^Orientation sent to (\d+) (?:recorded )?applicants?\.$/, (m) => ['Sent orientation', `${m[1]} applicant${m[1] === '1' ? '' : 's'}`, 'Orientation: not sent → sent']],
  [/^Activation link resent to (.+)\.$/, (m) => ['Resent activation link', m[1], '—']],
  [/^HRMD updated the promotion cycle dates(?: \((.+)\))?\.$/, (m, x) => ['Edited cycle dates', `Promotion Cycle ${x.cycle}`, m[1] ? m[1].split('; ').join('\n') : '—']],
  [/^HRMD exported the evaluation summary of (.+)\.$/, (m) => ['Exported summary', m[1], '—']],
  [/^HRMD opened (.+) of (.+)\.$/, (m) => ['Viewed document', `${m[1]} of ${m[2]}`, '—']],
  [/^HRMD (assigned|reassigned) (.+?) to (\d+) applicants?\./, (m) => [m[1] === 'assigned' ? 'Assigned evaluator' : 'Reassigned evaluator', `${m[3]} applicant${m[3] === '1' ? '' : 's'}`, `Evaluator: ${m[1] === 'assigned' ? 'none' : 'previous'} → ${m[2]}`]],
  [/^HRMD recorded the deliberation outcome for (.+) \((.+)\)\.$/, (m) => ['Recorded deliberation outcome', m[1], `Outcome: none → ${m[2]}`]],
  [/^HRMD recorded the BOR decision for (.+): (.+) \((.+)\)\.$/, (m) => ['Recorded BOR decision', m[1], `BOR decision: none → ${m[2]}`]],
  [/^HRMD closed the (.+) cycle:/, (m) => ['Closed cycle', m[1], 'Cycle: active → closed']],
];
export function describe(x) {
  if (x.detail) return { action: x.detail.event || 'Changed setup', record: x.detail.target || '—', change: x.detail.before || x.detail.after ? `${x.detail.before || 'none'} → ${x.detail.after || 'none'}` : '—' };
  for (const [re, fn] of RULES) { const m = x.text.match(re); if (m) { const [action, record, change] = fn(m, x); return { action, record, change }; } }
  return { action: x.rest.charAt(0).toUpperCase() + x.rest.slice(1).replace(/\.$/, ''), record: '—', change: '—' };
}