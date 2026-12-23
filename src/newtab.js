import { withArticle } from './article.js';
import { config } from './config.js';
import { splitSentence } from './highlight.js';
import { newEntry, readLog, save } from './log.js';
import { loadPacks } from './packs.js';
import { chooseWord, replay, stageOf } from './scheduler.js';
import { play, stop } from './sound.js';
import { endView, startView } from './view-timer.js';

const $ = (id) => document.getElementById(id);
const tab = $('tab');

let packs;
let current;
let revealTimer;
let undoTimer;
let busy = false;

function fitWord() {
  const h1 = $('greek');
  h1.style.fontSize = '';
  if (current.stage === 'known') return;
  const room = h1.clientWidth;
  if (h1.scrollWidth > room) h1.style.fontSize = `${parseFloat(getComputedStyle(h1).fontSize) * (room / h1.scrollWidth) * 0.99}px`;
}

function fillGreek(entry, stage) {
  const { word, sentence } = entry;
  const h1 = $('greek');
  const parts = stage === 'known' && splitSentence(sentence, word);
  if (parts) {
    const mark = document.createElement('mark');
    mark.textContent = parts[1];
    h1.replaceChildren(parts[0], mark, parts[2]);
  } else {
    h1.textContent = stage === 'known' ? sentence : withArticle(entry);
  }
}

function render(choice) {
  stop();
  current = choice;
  const { word, stage } = choice;
  const known = stage === 'known';
  const latin = stage === 'new' && `${word.latin[0].toUpperCase()}${word.latin.slice(1)}.`;

  tab.dataset.stage = stage;
  tab.dataset.gender = word.gender ?? '';
  fillGreek(word, stage);
  $('hook').textContent = known ? '' : [latin, word.hook].filter(Boolean).join(' ');
  $('meaning').textContent = known ? '' : word.meaning;
  $('sentence').textContent = known ? '' : word.sentence;
  $('translation').textContent = known ? '' : word.translation;

  clearTimeout(revealTimer);
  tab.classList.remove('waiting');
  if (stage === 'settling') {
    void tab.offsetWidth; // restarts the bar
    tab.style.setProperty('--wait', `${config.revealAfter}ms`);
    tab.classList.add('waiting');
    revealTimer = setTimeout(() => tab.classList.remove('waiting'), config.revealAfter);
  }
  tab.hidden = false;
  fitWord();
}

async function show(choice) {
  render(choice);
  await startView(choice.word.id);
}

async function showNext() {
  await show(chooseWord(await readLog(), packs, Date.now()));
}

function hideUndo() {
  clearTimeout(undoTimer);
  $('undo').hidden = true;
}

function offerUndo(entry, word) {
  $('undo').hidden = false;
  $('undo').onclick = once(async () => {
    hideUndo();
    await endView();
    await save(newEntry('undo', word.id, { target: entry.id }));
    const step = replay(await readLog()).get(word.id)?.step ?? 0;
    await show({ word, step, stage: stageOf(step) });
  });
  undoTimer = setTimeout(hideUndo, config.undoFor);
}

// Ignores clicks while an earlier one is still being saved.
const once = (action) => async () => {
  if (busy) return;
  busy = true;
  try { await action(); } finally { busy = false; }
};

// A known word shows only its sentence, so only the sentence is read.
$('listen').onclick = () => play(current.word.id, current.stage === 'known' ? ['sentence'] : ['word', 'sentence']);

$('next').onclick = once(async () => {
  hideUndo();
  const { word } = current;
  await endView();
  await save(newEntry('next', word.id));
  await showNext();
});

$('known').onclick = once(async () => {
  hideUndo();
  const { word } = current;
  await endView();
  const entry = newEntry('known', word.id);
  await save(entry);
  await showNext();
  offerUndo(entry, word);
});

addEventListener('resize', () => current && fitWord());
document.fonts.addEventListener('loadingdone', () => current && fitWord());

// A tab restored in the background picks its word when it is first looked at.
async function whenVisible() {
  while (document.hidden) await new Promise((done) => document.addEventListener('visibilitychange', done, { once: true }));
}

packs = await loadPacks();
await whenVisible();

// "Words so far" links here to show one word again, with all its help.
const asked = new URLSearchParams(location.search).get('word');
const word = packs.flatMap((pack) => pack.words).find((w) => w.id === asked);
if (asked) history.replaceState(null, '', location.pathname);
if (word) {
  await readLog();
  await show({ word, step: 0, stage: 'new' });
} else {
  await showNext();
}
