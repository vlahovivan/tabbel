// Times how long a word is visible and keeps its log entry up to date.
import { config } from './config.js';
import { newEntry, save } from './log.js';

let word = null;
let entry = null;
let shownSince = null;
let hiddenAt = null;
let timer = null;

function total() {
  const running = shownSince === null ? 0 : performance.now() - shownSince;
  return Math.min(Math.round(entry.ms + running), config.maxView);
}

function store() {
  const saved = { ...entry, ms: total() };
  if (saved.ms >= config.maxView) clearTimeout(timer);
  return save(saved);
}

function tick(delay) {
  timer = setTimeout(() => {
    tick(config.saveEvery);
    store();
  }, delay);
}

function resume() {
  if (!word || shownSince !== null) return;
  // Coming back to an old tab is a new view.
  if (!entry || (hiddenAt && Date.now() - hiddenAt >= config.sameViewWindow)) entry = newEntry('view', word, { ms: 0 });
  shownSince = performance.now();
  if (entry.ms < config.maxView) tick(Math.max(config.minView - entry.ms, 50));
}

function pause() {
  if (shownSince === null) return undefined;
  clearTimeout(timer);
  entry.ms = total();
  shownSince = null;
  hiddenAt = Date.now();
  return save(entry);
}

// Saves at once, so that the next tab knows this word was just shown.
export function startView(wordId) {
  word = wordId;
  entry = null;
  hiddenAt = null;
  resume();
  return document.hidden ? pause() : save(entry);
}

export async function endView() {
  await pause();
  word = null;
}

document.addEventListener('visibilitychange', () => (document.hidden ? pause() : resume()));
addEventListener('pagehide', pause);
addEventListener('pageshow', () => { if (!document.hidden) resume(); });
