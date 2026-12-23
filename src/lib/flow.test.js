import { describe, it, expect, vi } from 'vitest';
import { isPast } from './format.js';
import { cfpCleared, initialState, statusOf } from '../data/mock.js';
import { reviewSummary, submissionItems } from './items.js';
import { DEFAULT_SETUP } from './points.js';

describe('deadlines', () => {
  it('closes at 5:00 PM on the deadline day, as shown on screen', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 15, 16, 59));
    expect(isPast('2026-12-15')).toBe(false);
    vi.setSystemTime(new Date(2026, 11, 15, 17, 1));
    expect(isPast('2026-12-15')).toBe(true);
    vi.useRealTimers();
    expect(isPast('2020-01-01')).toBe(true);
    expect(isPast('')).toBe(false);
  });
});
describe('CFP screening gate', () => {
  it('opens credentials only after the evaluator clears the CFP', () => {
    expect(cfpCleared({ progress: 2 })).toBe(false);
    expect(cfpCleared({ progress: 2, cfpCleared: true })).toBe(true);
    expect(cfpCleared({ progress: 3 })).toBe(true);
    expect(statusOf({ progress: 2, evaluatorId: null })).toBe('Submitted');
    expect(statusOf({ progress: 2, evaluatorId: 'ev-reyes' })).toBe('Under Evaluation');
  });
});

describe('requirement setup', () => {
  it('starts with editable, non-retired requirements in every category', () => {
    for (const list of Object.values(DEFAULT_SETUP.types)) {
      expect(list.length).toBeGreaterThan(0);
      expect(list.every((t) => t.retired === false && t.id)).toBe(true);
    }
  });
});

describe('Application status (manuscript wording)', () => {
  const st = (extra = {}) => ({ feedback: {}, deliberation: {}, ...extra });
  it('walks Draft → Submitted → Under Evaluation → Deliberated → BOR Decision Recorded', () => {
    expect(statusOf({ id: 'x', progress: 0 }, st())).toBe('Draft');
    expect(statusOf({ id: 'x', progress: 1 }, st())).toBe('Submitted');
    expect(statusOf({ id: 'x', progress: 3, evaluatorId: 'e' }, st())).toBe('Under Evaluation');
    expect(statusOf({ id: 'x', progress: 5, evaluatorId: 'e' }, st({ deliberation: { x: { outcome: 'Recommended for Promotion' } } }))).toBe('Deliberated');
    expect(statusOf({ id: 'x', progress: 6 }, st())).toBe('BOR Decision Recorded');
  });
  it('shows For Revision for open corrections or a For Correction deliberation', () => {
    expect(statusOf({ id: 'x', progress: 3, evaluatorId: 'e' }, st({ feedback: { x: [{ resolved: false }] } }))).toBe('For Revision');
    expect(statusOf({ id: 'x', progress: 5 }, st({ deliberation: { x: { outcome: 'For Correction' } } }))).toBe('For Revision');
  });
});

describe('sample applicants', () => {
  it('list every CFP requirement, already reviewed', () => {
    const st = initialState();
    const items = submissionItems(st.applicants.find((a) => a.id === 'm-cruz')).filter((i) => i.group === 'cfp');
    expect(items.map((i) => i.id)).toEqual(['cfp-appointment', 'cfp-service', 'cfp-units', 'cfp-ter', 'cfp-rank-publication']);
    expect(reviewSummary(items, st.reviews['m-cruz']).pending).toBe(0);
  });
});