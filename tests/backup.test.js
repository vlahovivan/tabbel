import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromFile, toAdd, toFile } from '../src/backup.js';

const view = { id: 'a', device: 'd', type: 'view', word: 'el:nero', at: 1, ms: 3000 };
const known = { id: 'b', device: 'd', type: 'known', word: 'el:nero', at: 2 };

test('an export can be read back', () => {
  assert.deepEqual(fromFile(toFile([known, view], 5)), [view, known]);
});

test('importing twice adds nothing, and longer views win', () => {
  assert.deepEqual(toAdd([view, known], [view, known]), []);
  assert.deepEqual(toAdd([view], [{ ...view, ms: 9000 }, { ...view, ms: 100 }, known]), [{ ...view, ms: 9000 }, known]);
});

test('bad files are refused as a whole', () => {
  const file = (entries, extra) => JSON.stringify({ format: 'tabbel-log', version: 1, entries, ...extra });
  for (const bad of ['', 'null', '[]', '{}', file([], { version: 2 }), file([view, null]), file([{ ...view, ms: '5' }]), file([{ ...known, type: 'other' }]), file([{ ...known, type: 'undo' }])]) {
    assert.throws(() => fromFile(bad), Error, bad);
  }
});
