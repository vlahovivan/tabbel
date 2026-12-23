import { config } from './config.js';

const OFF = 'packsOff';

async function packsOff() {
  return (await chrome.storage.local.get(OFF))[OFF] ?? [];
}

export async function loadPacks() {
  const [off, ...packs] = await Promise.all([
    packsOff(),
    ...config.packs.map(async (path) => (await fetch(chrome.runtime.getURL(path))).json()),
  ]);
  return packs.map((pack) => ({ ...pack, enabled: !off.includes(pack.id) }));
}

export async function switchPack(id, on) {
  const off = (await packsOff()).filter((other) => other !== id);
  await chrome.storage.local.set({ [OFF]: on ? off : [...off, id] });
}
