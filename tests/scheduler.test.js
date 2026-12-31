import assert from 'node:assert/strict';
import { test } from 'node:test';
import { config } from '../src/config.js';
import { chooseWord, packProgress, replay, stageOf } from '../src/scheduler.js';

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const T0 = 1_798_020_000_000;
let n = 0;
const view = (word, at, ms = 4000) => ({ id: `v${n++}`, device: 'd', type: 'view', word, at: T0 + at, ms });
const known = (word, at) => ({ id: `k${n++}`, device: 'd', type: 'known', word, at: T0 + at });
const next = (word, at) => ({ id: `n${n++}`, device: 'd', type: 'next', word, at: T0 + at });
const undo = (target, at) => ({ id: `u${n++}`, device: 'd', type: 'undo', word: target.word, target: target.id, at: T0 + at });
const pack = (prefix, count, extra) => ({ id: prefix, order: 1, words: Array.from({ length: count }, (_, i) => ({ id: `${prefix}${i}` })), ...extra });
const step = (log, word = 'a0') => replay(log).get(word)?.step;
const pick = (log, packs, at) => chooseWord(log, packs, T0 + at).word.id;
// Puts a word at step 4 or 5 without waiting.
const learnt = (word, at) => [known(word, at)];

test('stages follow the spec table', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(stageOf), ['new', 'new', 'familiar', 'settling', 'settling', 'known']);
});

test('steps need 2 hours, then 1, 3, 7 and 16 days', () => {
  const log = [view('a0', 0)];
  let at = 0;
  [2 * HOUR, DAY, 3 * DAY, 7 * DAY, 16 * DAY].forEach((wait, i) => {
    assert.equal(step([...log, view('a0', at + wait - 1)]), i, `too early for step ${i + 1}`);
    at += wait;
    log.push(view('a0', at));
    assert.equal(step(log), i + 1);
  });
});

test('early views do not move a word or postpone it', () => {
  assert.equal(step([view('a0', 0), view('a0', HOUR), view('a0', 2 * HOUR)]), 1);
});

test('views under 3 seconds are ignored', () => {
  assert.equal(replay([view('a0', 0, 2999)]).size, 0);
  assert.equal(step([view('a0', 0, 3000)]), 0);
});

test('log order and duplicates do not matter, and the longest copy of a view wins', () => {
  const a = view('a0', 0, 0), b = view('a0', 2 * HOUR);
  const log = [b, { ...a, ms: 5000 }, a, b];
  assert.equal(step(log), 1);
  assert.deepEqual(replay(log), replay(log.toReversed()));
});

test('known moves to step 4, then 5, and never moves a word down', () => {
  const log = [view('a0', 0), known('a0', MIN)];
  assert.equal(step(log), 4);
  assert.equal(step([...log, known('a0', DAY)]), 5);
  assert.equal(step([...log, view('a0', 17 * DAY), view('a0', 60 * DAY)]), 5);
});

test('undo cancels only its own target', () => {
  const k = known('a0', MIN);
  assert.equal(step([view('a0', 0), k, undo(k, 2 * MIN)]), 0);
  const k2 = known('a0', DAY);
  assert.equal(step([view('a0', 0), k, k2, undo(k2, DAY + MIN)]), 4);
});

test('known words come back every 35 days', () => {
  const log = [known('a0', 0), known('a0', MIN)];
  assert.equal(replay(log).get('a0').due, T0 + MIN + 35 * DAY);
  log.push(view('a0', 36 * DAY));
  assert.equal(replay(log).get('a0').due, T0 + 71 * DAY);
});

test('an empty log starts with the first word', () => {
  assert.equal(pick([], [pack('a', 3)], 0), 'a0');
});

test('the most overdue word comes first', () => {
  const log = [view('a0', HOUR), view('a1', 0), view('a2', 2 * HOUR)];
  assert.equal(pick(log, [pack('a', 5)], 5 * HOUR), 'a1');
});

test('new words come until the limit is reached, then the least recently seen', () => {
  const limit = config.learningLimit;
  const packs = [pack('a', limit + 10)];
  const almost = Array.from({ length: limit - 1 }, (_, i) => view(`a${i}`, i * MIN));
  assert.equal(pick(almost, packs, limit * MIN), `a${limit - 1}`);
  assert.equal(pick([...almost, view(`a${limit - 1}`, (limit - 1) * MIN)], packs, limit * MIN), 'a0');
});

test('a word stays until it has been seen', () => {
  const quick = Array.from({ length: 10 }, (_, i) => view('a0', i * 1000, 900));
  assert.equal(pick(quick, [pack('a', 3)], 11_000), 'a0');
  const learning = [view('a0', 0), view('a1', MIN), view('a0', HOUR, 900), view('a0', HOUR + 1000, 900)];
  assert.equal(pick(learning, [pack('a', 2)], HOUR + 2000), 'a0');
});

test('a word that was seen is not on the next tab too, unless it is the only one', () => {
  assert.equal(pick([view('a0', 0)], [pack('a', 3)], MIN), 'a1');
  assert.equal(pick([view('a0', 0)], [pack('a', 1)], MIN), 'a0');
  assert.equal(pick([view('a0', 0), view('a0', 9 * HOUR)], [pack('a', 2)], 12 * HOUR), 'a1');
});

test('Next word keeps a word away for 5 minutes', () => {
  const log = [next('a0', 0), next('a1', 1000)];
  assert.equal(pick(log, [pack('a', 4)], 2000), 'a2');
  assert.equal(pick(log, [pack('a', 4)], 6 * MIN), 'a0');
  assert.equal(pick(log, [pack('a', 2)], 2000), 'a0', 'the oldest skip returns when all are skipped');
  assert.equal(replay(log).size, 0, 'skipping is not seeing');
});

test('the next pack starts when 80% of the first is at step 3', () => {
  const packs = [pack('b', 5, { order: 2 }), pack('a', 10)];
  const some = (count) => Array.from({ length: count }, (_, i) => learnt(`a${i}`, i)).flat();
  assert.equal(pick(some(7), packs, MIN), 'a7');
  assert.equal(pick(some(8), packs, MIN), 'b0');
  assert.equal(pick(some(8), [packs[1]], MIN), 'a8', 'leftovers are taught when no pack is unfinished');
});

test('easier levels come first, whatever the order in the list', () => {
  const packs = [pack('b', 5, { order: 1, level: 'B1' }), pack('a', 5, { order: 9, level: 'A2' }), pack('c', 5, { order: 2, level: 'B1' }), pack('off', 5, { level: 'A1', enabled: false })];
  assert.equal(pick([], packs, 0), 'a0');
  const states = replay(Array.from({ length: 4 }, (_, i) => known(`a${i}`, i)));
  assert.deepEqual(packProgress(packs, states).map((p) => [p.pack.id, p.status, p.met, p.settled, p.needed]),
    [['off', 'off', 0, 0, 4], ['a', 'finished', 4, 4, 4], ['b', 'learning', 0, 0, 4], ['c', 'waiting', 0, 0, 4]]);
});

test('a pack that is off gives no new words, but its met words stay in rotation', () => {
  const packs = [pack('a', 5, { enabled: false }), pack('b', 5, { order: 2 })];
  assert.equal(pick([], packs, 0), 'b0');
  assert.equal(pick([view('a0', 0), view('b0', MIN)], packs, 2 * HOUR), 'a0');
});

test('words missing from every pack are skipped, and inputs are not changed', () => {
  const log = Object.freeze([Object.freeze(view('gone', 0))]);
  assert.equal(pick(log, Object.freeze([pack('a', 2)]), DAY), 'a0');
});
