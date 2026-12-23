import { fromFile, toAdd, toFile } from './backup.js';
import { readLog, saveAll } from './log.js';
import { loadPacks, switchPack } from './packs.js';
import { STATUS } from './pack-status.js';
import { packProgress, replay, stageOf } from './scheduler.js';

const $ = (id) => document.getElementById(id);

function wordLink(word, step) {
  const link = document.createElement('a');
  link.href = `newtab.html?word=${encodeURIComponent(word.id)}`;
  link.className = `${stageOf(step)} ${word.gender ?? ''}`;
  link.textContent = word.word;
  return link;
}

function packRow({ pack, met, status }) {
  const row = document.createElement('div');
  const label = document.createElement('label');
  const box = document.createElement('input');
  const link = document.createElement('a');
  const about = document.createElement('span');
  box.type = 'checkbox';
  box.checked = pack.enabled;
  box.onchange = async () => {
    await switchPack(pack.id, box.checked);
    await render();
    document.querySelector(`#packs input[data-pack="${pack.id}"]`).focus();
  };
  box.dataset.pack = pack.id;
  box.setAttribute('aria-label', `Learn new words from ${pack.title}`);
  link.href = `packs.html?pack=${encodeURIComponent(pack.id)}`;
  link.textContent = pack.title;
  about.textContent = `${pack.level}, ${met} of ${pack.words.length} met. ${STATUS[status]}`;
  label.append(box);
  row.append(label, link, about);
  return row;
}

async function render() {
  const [packs, log] = await Promise.all([loadPacks(), readLog()]);
  const states = replay(log);
  const words = new Map(packs.flatMap((pack) => pack.words).map((w) => [w.id, w]));
  const met = [...states].filter(([id]) => words.has(id));

  $('intro').textContent = met.length
    ? 'The bigger the word, the better you know it. Click one to see it again.'
    : 'Nothing here yet. Words appear once you have seen them in a new tab.';
  $('words').replaceChildren(...met.map(([id, { step }]) => wordLink(words.get(id), step)));
  $('packs').replaceChildren(...packProgress(packs, states).map(packRow));
}

$('export').onclick = async () => {
  const now = Date.now();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([toFile(await readLog(), now)], { type: 'application/json' }));
  link.download = `tabbel-${new Date(now).toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
};

$('import').onclick = () => $('file').click();
$('file').onchange = async () => {
  const [file] = $('file').files;
  $('file').value = '';
  if (!file) return;
  try {
    const add = toAdd(await readLog(), fromFile(await file.text()));
    await saveAll(add);
    await render();
    $('status').textContent = add.length ? `Imported ${add.length} new ${add.length === 1 ? 'entry' : 'entries'}.` : 'Everything in this file was already here.';
  } catch (error) {
    $('status').textContent = `Nothing was imported. ${error.message}`;
  }
};

await render();
