// Security Log columns (Figma S1): who did it, event, target and result,
// read from the sentences the store writes. Setup entries carry them as detail.
const AUTO = ['System', 'Automatic'];
const ADMIN = ['System Admin', 'System Admin'];
// Only the event names Figma S1 uses; any other entry keeps its own sentence as the event.
const RULES = [
  [/^(.+) was restricted (?:for 1 hour )?after 5 failed attempts\.$/, (m) => [AUTO, 'Account restricted', m[1], 'Repeated failed sign-ins']],
  [/^The system administrator created an? (.+) account for (.+)\.$/, (m) => [ADMIN, 'Account created', m[2], m[1]]],
  [/^(.+) was deactivated by the system administrator\./, (m) => [ADMIN, 'Account deactivation', m[1], '']],
  [/^The restriction on (.+) was lifted by the system administrator\./, (m) => [ADMIN, 'Restriction lifted', m[1], '']],
  [/^The system administrator updated the rank and points setup\.$/, () => [ADMIN, 'Rank weights edited', 'Rank tables', '']],
];
// Who did the other entries, read from the start of the sentence.
const WHO = [
  [/^(.+)'s 1-hour restriction ended\.$/, () => AUTO],
  [/^A password reset link was sent to /, () => AUTO],
  [/^The system administrator |^.+ was reactivated by the system administrator\./, () => ADMIN],
  [/^HRMD Office /, () => ['HRMD Office', 'HRMD']],
  [/^(.+?) (?:had a failed log-in attempt|set a new password|changed their password)/, (m) => [m[1], '']],
  [/^(.+) edited\. Setup v/, () => ADMIN],
];

export function securityRow(x) {
  if (x.detail) return { who: ADMIN[0], whoRole: ADMIN[1], event: x.detail.event || 'Setup changed', target: x.detail.target || '—', sub: '', result: 'Success' };
  for (const [re, fn] of RULES) {
    const m = x.text.match(re);
    if (m) { const [[who, whoRole], event, target, sub, result = 'Success'] = fn(m); return { who, whoRole, event, target, sub, result }; }
  }
  const hit = WHO.find(([re]) => re.test(x.text));
  const [who, whoRole] = hit ? hit[1](x.text.match(hit[0])) : AUTO;
  return { who, whoRole, event: x.text.replace(/\.$/, ''), target: '—', sub: '', result: /failed log-in attempt/.test(x.text) ? 'Failed' : 'Success' };
}