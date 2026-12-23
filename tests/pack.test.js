import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { config } from '../src/config.js';
import { splitSentence } from '../src/highlight.js';

const packs = await Promise.all(config.packs.map(async (p) => JSON.parse(await readFile(new URL(`../${p}`, import.meta.url)))));

test('every word is complete and has a unique ID', () => {
  for (const p of packs) assert.match(p.level, /^(A1|A2|B1|B2|C1|C2)$/, p.id);
  const words = packs.flatMap((p) => p.words);
  assert.equal(new Set(words.map((w) => w.id)).size, words.length);
  for (const w of words) {
    for (const key of ['word', 'latin', 'meaning', 'sentence', 'translation']) assert.ok(w[key], `${w.id} ${key}`);
    assert.equal(w.kind === 'noun', ['m', 'f', 'n'].includes(w.gender), `${w.id} gender`);
  }
});

test('every word can be highlighted in its own sentence', () => {
  for (const w of packs.flatMap((p) => p.words)) {
    const parts = splitSentence(w.sentence, w.word);
    assert.ok(parts, w.id);
    assert.equal(parts.join(''), w.sentence);
  }
});

test('highlighting copes with endings, accents and capitals', () => {
  assert.equal(splitSentence('Δεν έχω χρόνο.', 'χρόνος')[1], 'χρόνο');
  assert.equal(splitSentence('Το όνομά μου είναι Ιβάν.', 'όνομα')[1], 'όνομά');
  assert.equal(splitSentence('Γεια σου, Μαρία!', 'γεια σου')[1], 'Γεια σου');
  assert.equal(splitSentence('Δεν ξέρω.', 'γάτα'), null);
});

test('every word and sentence has audio that says the current text', async () => {
  const folder = new URL(`../${config.audio}/`, import.meta.url);
  const texts = JSON.parse(await readFile(new URL('texts.json', folder)));
  const articles = { m: 'ο ', f: 'η ', n: 'το ' };
  for (const w of packs.flatMap((p) => p.words)) {
    const key = w.id.split(':')[1];
    assert.equal(texts[`${key}-word`]?.toLowerCase(), `${articles[w.gender] ?? ''}${w.word}.`.toLowerCase(), `${key}: run tools/make-audio.py`);
    assert.equal(texts[`${key}-sentence`], w.sentence, `${key}: run tools/make-audio.py`);
    for (const part of ['word', 'sentence']) {
      const file = await readFile(new URL(`${key}-${part}.ogg`, folder));
      assert.ok(file.length > 1000 && file.subarray(0, 4).toString() === 'OggS', `${key}-${part}.ogg`);
    }
  }
});
