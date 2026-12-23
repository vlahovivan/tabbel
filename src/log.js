// Append-only log in chrome.storage.local. Each entry has its own key, so tabs can't overwrite each other.
const PREFIX = 'log:';

async function deviceId() {
  const { device } = await chrome.storage.local.get('device');
  if (device) return device;
  const id = crypto.randomUUID();
  await chrome.storage.local.set({ device: id });
  return id;
}

let device;

export async function readLog() {
  device ??= await deviceId();
  const all = await chrome.storage.local.get(null);
  return Object.keys(all).filter((key) => key.startsWith(PREFIX)).map((key) => all[key]);
}

// Call readLog() once first: it sets the device ID.
export const newEntry = (type, word, extra) =>
  ({ id: crypto.randomUUID(), device, type, word, at: Date.now(), ...extra });

export const save = (entry) => chrome.storage.local.set({ [PREFIX + entry.id]: entry });

export const saveAll = (entries) =>
  chrome.storage.local.set(Object.fromEntries(entries.map((entry) => [PREFIX + entry.id, entry])));
