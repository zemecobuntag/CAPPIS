import { describe, it, expect } from 'vitest';
import { securityRow } from './security.js';

describe('security log columns', () => {
  it('uses the Figma event names', () => {
    expect(securityRow({ text: 'K. Aquino was restricted after 5 failed attempts.' })).toEqual({ who: 'System', whoRole: 'Automatic', event: 'Account restricted', target: 'K. Aquino', sub: 'Repeated failed sign-ins', result: 'Success' });
    expect(securityRow({ text: 'The system administrator created a CAPP Evaluator account for M. Dela Cruz.' })).toMatchObject({ event: 'Account created', target: 'M. Dela Cruz', sub: 'CAPP Evaluator' });
    expect(securityRow({ text: 'x', detail: { event: 'Requirement retired', target: 'A › B' } })).toMatchObject({ who: 'System Admin', event: 'Requirement retired', target: 'A › B' });
  });
  it('keeps the sentence for other entries, with who did it and the result', () => {
    expect(securityRow({ text: 'J. Reyes had a failed log-in attempt (2 of 5).' })).toEqual({ who: 'J. Reyes', whoRole: '', event: 'J. Reyes had a failed log-in attempt (2 of 5)', target: '—', sub: '', result: 'Failed' });
    expect(securityRow({ text: 'HRMD Office changed the promotion cycle dates.' })).toMatchObject({ who: 'HRMD Office', whoRole: 'HRMD', result: 'Success' });
  });
});