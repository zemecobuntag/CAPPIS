import { describe, it, expect } from 'vitest';
import { computePoints, computedRank, sumRaw, fmt, DEFAULT_SETUP } from './points.js';

describe('points formula', () => {
  it('matches the Form 2 example (71.435)', () => {
    const r = computePoints({ experience: 0.014, growth: 7.147 }, 'Associate Professor');
    expect(fmt(r.rows.find((x) => x.key === 'experience').weighted)).toBe('0.006');
    expect(fmt(r.rows.find((x) => x.key === 'growth').weighted)).toBe('1.429');
    expect(fmt(r.subtotal)).toBe('1.435');
    expect(fmt(r.base)).toBe('70.000');
    expect(fmt(r.total)).toBe('71.435');
  });

  it('uses the base points of the applied rank', () => {
    expect(computePoints({}, 'Full Professor').total).toBe(100);
    expect(computePoints({}, 'Instructor').total).toBe(0);
  });

  it('uses the weights of the applied rank (ISRP Table 2)', () => {
    expect(computePoints({ productivity: 10 }, 'Instructor').total).toBe(10);
    expect(computePoints({ productivity: 10 }, 'Full Professor').total).toBe(108);
    expect(computePoints({ education: 10 }, 'University Professor').total).toBe(420);
  });

  it('sums raw points per criterion', () => {
    const raw = sumRaw([
      { criterion: 'productivity', points: 15 },
      { criterion: 'productivity', points: 8 },
      { criterion: 'growth', points: 4 },
    ]);
    expect(raw.productivity).toBe(23);
    expect(raw.growth).toBe(4);
    expect(raw.education).toBe(0);
  });

  it('computes the rank from total points', () => {
    expect(computedRank(38.5)).toBe('Assistant Professor');
    expect(computedRank(71.435)).toBe('Associate Professor');
    expect(computedRank(112.25)).toBe('Full Professor');
    expect(computedRank(DEFAULT_SETUP.base['University Professor'])).toBe('University Professor');
  });
});

describe('projected rank', () => {
  it('picks the highest rank and level the rounded total reaches', async () => {
    const { projectedRank } = await import('./points.js');
    expect(projectedRank(66.9)).toBe('Assistant Professor I · 67 pts');
    expect(projectedRank(0)).toBe('—');
    expect(projectedRank(30)).toBe('Instructor I · 30 pts');
    expect(projectedRank(112.25)).toBe('Associate Professor II · 112 pts');
  });
});

describe('pickable requirement types', () => {
  it('keeps a retired requirement until its retirement takes effect', async () => {
    const { pickableTypes } = await import('./points.js');
    const list = [{ id: 'a' }, { id: 'b', retired: true, retiredInfo: { from: 'AY 2027–2028 promotion cycle' } }, { id: 'c', retired: true, retiredInfo: { from: 'AY 2026–2027 promotion cycle' } }, { id: 'd', retired: true }];
    expect(pickableTypes(list, 'AY 2026–2027').map((t) => t.id)).toEqual(['a', 'b']);
  });
});