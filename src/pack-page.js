// Shows every word in a pack. It only reads the log, so looking around never changes progress.
import { withArticle } from './article.js';
import { readLog } from './log.js';
import { STATUS } from './pack-status.js';
import { loadPacks } from './packs.js';
import { packProgress, replay, stageOf } from './scheduler.js';
import { play } from './sound.js';

const STAGES = { new: 'New', familiar: 'Familiar', settling: 'Settling', known: 'Known' };
const SPEAKER = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" stroke-linejoin="round"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" stroke-linecap="round"/></svg>';
const $ = (id) => document.getElementById(id);

function el(tag, props, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}

function row(word, states) {
  const listen = el('button', { type: 'button', title: 'Listen', innerHTML: SPEAKER, onclick: () => play(word.id, ['word', 'sentence']) });
  listen.setAttribute('aria-label', `Listen to ${word.latin}`);
  const state = states.get(word.id);
  return el('li', {},
    el('p', { className: 'greek', lang: 'el' }, el('span', { className: word.gender ?? '' }, withArticle(word))),
    el('div', { className: 'meaning' }, el('p', {}, el('b', {}, word.meaning)), el('p', {}, word.latin)),
    el('div', { className: 'example' }, el('p', { lang: 'el' }, el('b', {}, word.sentence)), el('p', {}, word.translation), word.hook && el('p', {}, word.hook)),
    el('p', { className: 'stage' }, state ? STAGES[stageOf(state.step)] : 'Not met'),
    listen);
}

const [packs, log] = await Promise.all([loadPacks(), readLog()]);
const states = replay(log);
const progress = packProgress(packs, states);
const asked = new URLSearchParams(location.search).get('pack');
const shown = progress.find((p) => p.pack.id === asked) ?? progress.find((p) => p.status === 'learning') ?? progress[0];
const { pack, met, settled, needed, status } = shown;

$('nav').append(...progress.map((p) => {
  const link = el('a', { href: `packs.html?pack=${encodeURIComponent(p.pack.id)}` }, `${p.pack.title} (${p.pack.level})`);
  if (p === shown) link.setAttribute('aria-current', 'page');
  return link;
}));
document.title = pack.title;
$('title').textContent = pack.title;
$('about').textContent = `Level ${pack.level}. ${STATUS[status]}. ${met} of ${pack.words.length} words met, ${settled} settled.`
  + (status === 'learning' ? ` The next pack starts when ${needed} have settled.` : '');
$('unchecked').hidden = pack.reviewed !== false;
$('list').append(...pack.words.map((word) => row(word, states)));
