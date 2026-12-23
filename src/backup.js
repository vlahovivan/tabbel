// The log as a file. Pure functions, no DOM or storage.
const FORMAT = 'tabbel-log';
const TYPES = ['view', 'known', 'next', 'undo'];
const isText = (value) => typeof value === 'string' && value.length > 0 && value.length < 200;
const isNumber = (value) => Number.isFinite(value) && value >= 0;

export const toFile = (log, now) =>
  JSON.stringify({ format: FORMAT, version: 1, exportedAt: now, entries: log.toSorted((a, b) => a.at - b.at) }, null, 1);

function isEntry(e) {
  return e !== null && typeof e === 'object' && isText(e.id) && isText(e.device) && isText(e.word) && isNumber(e.at)
    && TYPES.includes(e.type) && (e.type !== 'view' || isNumber(e.ms)) && (e.type !== 'undo' || isText(e.target));
}

// Throws when the file isn't a complete, valid export, so that a bad file changes nothing.
export function fromFile(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('This file is not a Tabbel export.'); }
  if (data?.format !== FORMAT || !Array.isArray(data.entries)) throw new Error('This file is not a Tabbel export.');
  if (data.version !== 1) throw new Error('This file comes from a newer version of the extension.');
  if (!data.entries.every(isEntry)) throw new Error('This file is damaged.');
  return data.entries;
}

// Returns the imported entries that are new, or longer copies of a view we have.
export function toAdd(log, imported) {
  const have = new Map(log.map((e) => [e.id, e]));
  const add = new Map();
  for (const e of imported) {
    const seen = add.get(e.id) ?? have.get(e.id);
    if (!seen || (e.type === 'view' && seen.type === 'view' && e.ms > seen.ms)) add.set(e.id, e);
  }
  return [...add.values()];
}
