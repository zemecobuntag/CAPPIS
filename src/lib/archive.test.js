import { describe, expect, it } from 'vitest';
import { nextQuarter, quarterOf, seedArchive, archiveYears, countOutcomes } from '../data/archive.js';

describe('Records Archive', () => {
  it('files a cycle under the quarter of its submission deadline', () => {
    expect(quarterOf('2026-12-15')).toEqual({ year: 2026, quarter: 'Q4' });
    expect(quarterOf('2027-01-05')).toEqual({ year: 2027, quarter: 'Q1' });
    expect(quarterOf('2026-06-30')).toEqual({ year: 2026, quarter: 'Q2' });
  });
  it('rolls deferred applicants into the next quarter, across the year end', () => {
    expect(nextQuarter({ year: 2026, quarter: 'Q4' })).toEqual({ year: 2027, quarter: 'Q1' });
    expect(nextQuarter({ year: 2026, quarter: 'Q2' })).toEqual({ year: 2026, quarter: 'Q3' });
  });
  it('seeds read-only history: BOR-decided records carry a resolution, For Correction ones roll over', () => {
    const a = seedArchive();
    expect(archiveYears(a)).toEqual([2026, 2025, 2024]);
    for (const r of a) {
      if (r.bor) expect(r.bor.number).toMatch(/\d/);
      else expect(r.nextStep).toMatch(/^Rolled over to/);
    }
    const c = countOutcomes(a);
    expect(c.approved + c.forCorrection).toBe(c.total);
  });
});
