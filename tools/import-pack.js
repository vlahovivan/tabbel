// Builds draft packs from the word lists in tools/lists/. Run: npm run import -- el-cafe-food
// The kind and gender come from English Wiktionary through kaikki.org (CC BY-SA). The rest is
// written by hand in the list. A Greek speaker still has to check every entry.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { toLatin } from './latin.js';

const root = new URL('../', import.meta.url);
const KINDS = { noun: 'noun', verb: 'verb', adj: 'adjective', adv: 'adverb' };
const GENDERS = { masculine: 'm', feminine: 'f', neuter: 'n' };
const AT_ONCE = 4;
const readJson = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));

async function lookUp(word) {
  const path = [word[0], word.slice(0, 2), word].map(encodeURIComponent).join('/');
  const response = await fetch(`https://kaikki.org/dictionary/Greek/meaning/${path}.jsonl`, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`Wiktionary has no page for it (${response.status})`);
  return (await response.text()).trim().split('\n').map((line) => JSON.parse(line));
}

async function build(item) {
  const entries = (await lookUp(item.word)).filter((e) => KINDS[e.pos]);
  // The hand-written meaning says which entry is meant: "the …" is a noun, "I …" is a verb.
  // A list can also say so itself with "pos", as for Monday, and "kind" where
  // Wiktionary files an adjective like κουρασμένος under its verb.
  const pos = item.pos ?? (item.meaning.startsWith('the ') ? 'noun' : item.meaning.startsWith('I ') ? 'verb' : null);
  const entry = entries.find((e) => (pos ? e.pos === pos : e.pos !== 'noun' && e.pos !== 'verb'));
  if (!entry) throw new Error(`no matching entry, only: ${entries.map((e) => e.pos).join(', ') || 'none'}`);

  let gender = null;
  if (entry.pos === 'noun') {
    const found = new Set(entry.senses.flatMap((s) => s.tags ?? []).filter((t) => GENDERS[t]));
    if (found.size !== 1) throw new Error(`gender is unclear: ${[...found].join(', ') || 'none given'}`);
    gender = GENDERS[[...found][0]];
  }
  console.log(`  ${item.word} ${gender ?? '-'}: ${item.meaning} | ${entry.senses.flatMap((s) => s.glosses ?? []).slice(0, 3).join('; ')}`);
  return {
    id: item.id, word: item.word, latin: toLatin(item.word), meaning: item.meaning, kind: item.kind ?? KINDS[entry.pos], gender,
    sentence: item.sentence, translation: item.translation, hook: item.hook, reviewed: false,
  };
}

async function importList(name) {
  const list = await readJson(`tools/lists/${name}.json`);
  console.log(`${list.title}: ours | Wiktionary`);
  const words = new Array(list.words.length);
  const problems = [];
  const queue = list.words.entries();
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (const [i, item] of queue) {
      try { words[i] = await build(item); } catch (error) { problems.push(`${item.word}: ${error.message}`); }
    }
  }));
  if (problems.length) throw new Error(`${name} was not written.\n  ${problems.join('\n  ')}`);

  const { words: _, ...about } = list;
  const head = { ...about, reviewed: false, source: 'Kind and gender: English Wiktionary via kaikki.org, CC BY-SA' };
  const lines = words.map((w) => `    ${JSON.stringify(w)}`).join(',\n');
  await writeFile(new URL(`packs/${name}.json`, root), `${JSON.stringify(head, null, 2).slice(0, -2)},\n  "words": [\n${lines}\n  ]\n}\n`);
}

const names = process.argv.slice(2);
if (!names.length) {
  const lists = (await readdir(new URL('tools/lists/', root))).map((f) => f.replace('.json', ''));
  console.error(`Name the lists to import: ${lists.join(', ')}. This overwrites their packs.`);
  process.exit(1);
}
for (const name of names) {
  try { await importList(name); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
