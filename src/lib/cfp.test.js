import { describe, expect, it } from 'vitest';
import { cfpProblems, cfpReviewItems, serviceLength, terAverage, terSemesters } from './cfp.js';

const file = { name: 'x.pdf', size: 1000 };
const full = {
  appointment: { files: [file, file] },
  service: { start: '2020-06-01' },
  units: { units: '18', semester: '1st semester', year: '2026–2027', files: [file] },
  ter: { scores: ['85.2', '85.6', '85.4', '85.8'], files: [file] },
  rank: { publication: { on: true, mode: 'reuse', reuse: ['pub-seaweed'] } },
  bor: { file },
};

describe('CFP requirements', () => {
  it('accepts a complete form and lists one review item per row', () => {
    expect(cfpProblems(full)).toEqual([]);
    expect(cfpReviewItems(full).map((i) => i.key)).toEqual(['appointment', 'service', 'units', 'ter', 'rank-publication', 'bor']);
  });
  it('needs the BOR form only when an option reuses approved credentials', () => {
    expect(cfpProblems({ ...full, bor: {} }).map(([k]) => k)).toEqual(['bor']);
    const fresh = { ...full, bor: {}, rank: { research: { on: true, mode: 'new', entries: [{ title: 'A', file }, { title: 'B', file }] } } };
    expect(cfpProblems(fresh)).toEqual([]);
    expect(cfpProblems({ ...fresh, rank: { research: { on: true, mode: 'new', entries: [{ title: 'A', file }] } } }).map(([k]) => k)).toEqual(['rank']);
  });
  it('blocks a ticked option that is incomplete even when another option is complete', () => {
    const rank = { ...full.rank, research: { on: true, mode: 'new', entries: [] } };
    expect(cfpProblems({ ...full, rank }).map(([k]) => k)).toEqual(['rank']);
    expect(cfpProblems({ ...full, rank: { ...rank, research: { on: false } } })).toEqual([]);
  });
  it('checks service length, units and TER average', () => {
    expect(serviceLength('2024-06-01', new Date('2026-12-01'))).toMatchObject({ text: '2 years, 6 months', meets: true });
    expect(serviceLength('2026-01-01', new Date('2026-12-01')).meets).toBe(false);
    expect(terAverage(['85.2', '85.6', '85.4', '85.8'])).toBeCloseTo(85.5);
    expect(terAverage(['85', '', '85', '85'])).toBeNull();
    expect(cfpProblems({ ...full, units: { ...full.units, units: '2' }, ter: { ...full.ter, scores: ['80', '80', '80', '80'] } }).map(([k]) => k)).toEqual(['units', 'ter']);
    expect(terSemesters('AY 2026–2027')).toEqual(['AY 2024–2025 · 1st', 'AY 2024–2025 · 2nd', 'AY 2025–2026 · 1st', 'AY 2025–2026 · 2nd']);
  });
});