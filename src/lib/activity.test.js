import { describe as group, it, expect } from 'vitest';
import { describe } from './activity.js';

const row = (text, extra = {}) => describe({ text, rest: text, cycle: 'AY 2026–2027', ...extra });

group('activity log columns', () => {
  it('reads action, record and before → after from log sentences', () => {
    expect(row('HRMD assigned J. Reyes to 5 applicants.')).toEqual({ action: 'Assigned evaluator', record: '5 applicants', change: 'Evaluator: none → J. Reyes' });
    expect(row('K. Aquino confirmed the evaluation for K. Uy (For Revision).')).toEqual({ action: 'Confirmed evaluation (for revision)', record: 'K. Uy', change: 'Status: In progress → Complete' });
    expect(row('HRMD updated the promotion cycle dates (Submission deadline: Dec 15, 2026 → Dec 28, 2026).').change).toBe('Submission deadline: Dec 15, 2026 → Dec 28, 2026');
    expect(row('HRMD updated the promotion cycle dates.').record).toBe('Promotion Cycle AY 2026–2027');
  });
  it('uses setup detail, and falls back to the sentence', () => {
    expect(row('x', { detail: { event: 'Requirement added', target: 'A › B', after: 'B · 5 points' } })).toEqual({ action: 'Requirement added', record: 'A › B', change: 'none → B · 5 points' });
    expect(row('something new happened.')).toEqual({ action: 'Something new happened', record: '—', change: '—' });
  });
});