// Pure functions of (view log, packs, current time). No DOM, no storage.
import { config } from './config.js';

const LAST_STEP = config.stepWaits.length;

export function stageOf(step) {
  if (step <= 1) return 'new';
  if (step === 2) return 'familiar';
  if (step < LAST_STEP) return 'settling';
  return 'known';
}

const waitAt = (step) => (step < LAST_STEP ? config.stepWaits[step] : config.knownReturn);

// Drops duplicate IDs. A view is saved again as it gets longer, so the longest copy wins.
function tidy(log) {
  const byId = new Map();
  for (const entry of log) {
    const seen = byId.get(entry.id);
    if (!seen || (entry.ms ?? 0) > (seen.ms ?? 0)) byId.set(entry.id, entry);
  }
  return [...byId.values()].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
}

const undoneIds = (entries) => new Set(entries.filter((e) => e.type === 'undo').map((e) => e.target));

// Returns Map(word ID -> { step, steppedAt, seenAt, due, knownCount }) for every word met so far.
export function replay(log) {
  const entries = tidy(log);
  const undone = undoneIds(entries);
  const words = new Map();

  for (const { id, type, word, at, ms } of entries) {
    if (type === 'view') {
      if (ms < config.minView) continue;
      const state = words.get(word);
      if (!state) {
        words.set(word, { step: 0, steppedAt: at, seenAt: at, countedAt: at, knownCount: 0 });
        continue;
      }
      state.seenAt = at;
      if (at - state.countedAt < config.sameViewWindow) continue;
      state.countedAt = at;
      if (at - state.steppedAt >= waitAt(state.step)) {
        state.step = Math.min(state.step + 1, LAST_STEP);
        state.steppedAt = at;
      }
    } else if (type === 'known' && !undone.has(id)) {
      const state = words.get(word) ?? { step: 0, countedAt: at, knownCount: 0 };
      state.knownCount += 1;
      state.step = state.knownCount > 1 ? LAST_STEP : Math.max(state.step, config.firstKnownStep);
      state.steppedAt = at;
      state.seenAt = at;
      words.set(word, state);
    }
  }
  for (const state of words.values()) state.due = state.steppedAt + waitAt(state.step);
  return words;
}

// Easier levels come first (A1, A2, B1 ...), and `order` decides within a level.
const byLevel = (a, b) => (a.level ?? '').localeCompare(b.level ?? '') || a.order - b.order;

// Returns the packs in learning order, each as { pack, met, settled, needed, status }.
// status is 'off', 'finished', 'learning' (new words come from it now) or 'waiting'.
export function packProgress(packs, states) {
  let learning = false;
  return packs.toSorted(byLevel).map((pack) => {
    const met = pack.words.filter((w) => states.has(w.id)).length;
    const settled = pack.words.filter((w) => states.get(w.id)?.step >= config.packDoneStep).length;
    const needed = Math.ceil(pack.words.length * config.packDoneShare - 1e-9);
    let status = 'waiting';
    if (pack.enabled === false) status = 'off';
    else if (settled >= needed) status = 'finished';
    else if (!learning) { status = 'learning'; learning = true; }
    return { pack, met, settled, needed, status };
  });
}

// New words come from the first unfinished pack that is on. Once every such pack is
// finished, the words that were left over in them get their turn.
function newWords(packs, states) {
  const progress = packProgress(packs, states).filter((p) => p.status !== 'off');
  const from = progress.filter((p) => p.status === 'learning');
  return (from.length ? from : progress).flatMap((p) => p.pack.words.filter((w) => !states.has(w.id)));
}

// Returns { word, step, stage } for the next tab.
export function chooseWord(log, packs, now) {
  const states = replay(log);
  const byId = new Map();
  for (const pack of packs) for (const w of pack.words) if (!byId.has(w.id)) byId.set(w.id, w);

  // A word stays until it has been seen, so opening ten tabs quickly shows it ten times.
  // Once seen it doesn't repeat on the next tab, and "Next word" sends it away for a while.
  const entries = tidy(log);
  const undone = undoneIds(entries);
  const last = entries.findLast((e) =>
    (e.type === 'view' && e.ms >= config.minView) || (e.type === 'known' && !undone.has(e.id)))?.word;
  const skippedAt = new Map(entries
    .filter((e) => e.type === 'next' && e.at > now - config.skipFor && byId.has(e.word))
    .map((e) => [e.word, e.at]));
  const free = (id) => id !== last && !skippedAt.has(id);

  const met = [...states].filter(([id]) => byId.has(id)).map(([id, s]) => ({ id, ...s }));
  const learning = met.filter((s) => s.step <= config.learningMaxStep);
  const others = met.filter((s) => free(s.id));
  const first = (list, key) => list.toSorted((a, b) => a[key] - b[key])[0]?.id;
  const skipped = [...skippedAt].filter(([id]) => id !== last).map(([id, at]) => ({ id, at }));

  const id =
    first(others.filter((s) => s.due <= now), 'due') ??
    (learning.length < config.learningLimit ? newWords(packs, states).find((w) => free(w.id))?.id : undefined) ??
    first(others.filter((s) => s.step <= config.learningMaxStep), 'seenAt') ??
    first(others, 'seenAt') ??
    first(skipped, 'at') ??
    (byId.has(last) ? last : byId.keys().next().value);

  const step = states.get(id)?.step ?? 0;
  return { word: byId.get(id), step, stage: stageOf(step) };
}
