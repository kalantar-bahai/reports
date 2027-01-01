import { describe, expect, test } from 'vitest';
import { cycleCounts, timingLine } from './timing';

describe('the timing line (#30)', () => {
  test('fixed labels, counts and ms, rounded', () => {
    expect(timingLine('growth', {
      authMs: 40.4, dataMs: 8300.2, totalMs: 8400.4, counts: { cycles: 3, live: 1 }, upMs: 900.2,
      calls: [{ operation: 'GrowthProfile', ms: 8200.6, tokenMs: 30.1, ok: true }, { operation: 'Other', ms: 5, tokenMs: 0, ok: false }],
    })).toBe('timing growth: total=8400ms auth=40ms data=8300ms render=100ms cn.GrowthProfile=8201ms(token=30ms)'
      + ' cn.Other=5ms(token=0ms,failed) cycles=3 live=1 up=900ms');
  });

  test('the cycles cluster-notebook works out on each read: not final, not imported', () => {
    expect(cycleCounts([
      { status: 'FINAL', figuresSource: 'COMPUTED' },
      { status: 'FINAL', figuresSource: 'SRP_IMPORT' },
      { status: 'PRELIMINARY', figuresSource: 'COMPUTED' },
      { status: 'PRELIMINARY', figuresSource: 'COMPUTED' },
      { status: 'NONE', figuresSource: null },
    ])).toEqual({ cycles: 5, live: 2, final: 2, imported: 1 });
  });
});
