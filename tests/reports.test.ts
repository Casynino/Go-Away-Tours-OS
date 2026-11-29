import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { csvCell, keyOf, lastMonths } from '../src/lib/reports';

describe('reports', () => {
  it('counts months in Tanzania time across a new year', () => {
    assert.deepEqual(lastMonths(3, new Date('2027-01-15T00:00:00Z')).map((m) => m.key), ['2026-11', '2026-12', '2027-01']);
    assert.equal(keyOf(new Date('2026-11-30T22:00:00Z')), '2026-12', 'already December in Moshi');
  });
  it('never lets a spreadsheet cell become a formula', () => {
    assert.equal(csvCell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
    assert.equal(csvCell('Asha'), '"Asha"');
  });
});
