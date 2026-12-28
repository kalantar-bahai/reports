import { describe, expect, test } from 'vitest';
import { layOut, writeWorkbook, type SheetSpec } from '.';
import { readBack } from './readBack';

// A three-row header with merges across and down, in the way SRP's exports have them. Made-up figures.
const SPEC: SheetSpec = {
  name: 'Summary',
  header: [
    [{ text: 'Place', rows: 3 }, { text: 'Core activities', cols: 4 }],
    [{ text: 'Study circles', cols: 2 }, { text: 'Children’s classes', cols: 2 }],
    [{ text: 'Number' }, { text: 'Participants' }, { text: 'Number' }, { text: 'Participants' }],
  ],
  rows: [['Made-up locality', 3, 21, 2, null]],
  freezeHeader: true,
};

describe('header layout', () => {
  test('cells skip the columns that merges from above take', () => {
    expect(layOut(SPEC.header).map(p => [p.row, p.col, p.cell.text])).toEqual([
      [1, 1, 'Place'], [1, 2, 'Core activities'],
      [2, 2, 'Study circles'], [2, 4, 'Children’s classes'],
      [3, 2, 'Number'], [3, 3, 'Participants'], [3, 4, 'Number'], [3, 5, 'Participants'],
    ]);
  });
});

describe('writeWorkbook', () => {
  test('a 3-row merged header and its rows read back the same', async () => {
    const file = readBack(await writeWorkbook([SPEC]));
    expect(file.sheetNames).toEqual(['Summary']);
    expect([...file.merges].sort()).toEqual(['A1:A3', 'B1:E1', 'B2:C2', 'D2:E2']);
    expect(file.frozenRows).toBe(3);
    expect(readBack(await writeWorkbook([{ ...SPEC, freezeHeader: false }])).frozenRows).toBe(0);
    expect(file.cells).toEqual({
      A1: 'Place', B1: 'Core activities',
      B2: 'Study circles', D2: 'Children’s classes',
      B3: 'Number', C3: 'Participants', D3: 'Number', E3: 'Participants',
      // Not recorded stays empty, never 0.
      A4: 'Made-up locality', B4: 3, C4: 21, D4: 2,
    });
  });
});
