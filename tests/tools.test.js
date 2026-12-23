import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { toLatin } from '../tools/latin.js';

test('Latin spelling matches the hand-written first pack', async () => {
  const pack = JSON.parse(await readFile(new URL('../packs/el-first-words.json', import.meta.url)));
  assert.deepEqual(pack.words.map((w) => toLatin(w.word)), pack.words.map((w) => w.latin));
});

test('Latin spelling of letter pairs', () => {
  const pairs = { μπίρα: 'bíra', ντομάτα: 'domáta', άντρας: 'ándras', τσάι: 'tsái', παραγγέλνω: 'parangélno', μαγειρεύω: 'mayirévo', αυλή: 'avlí', οικογένεια: 'ikoyénia', παππούς: 'pappoús' };
  for (const [greek, latin] of Object.entries(pairs)) assert.equal(toLatin(greek), latin);
});
