// Plays the bundled audio. Only ever call play() from a click: tabs open during calls.
import { config } from './config.js';

let player = null;

const fileFor = (wordId, part) => chrome.runtime.getURL(`${config.audio}/${wordId.split(':')[1]}-${part}.ogg`);

export function stop() {
  player?.pause();
  player = null;
}

// Plays the parts one after another, for example ['word', 'sentence'].
export function play(wordId, parts) {
  stop();
  const [part, ...rest] = parts;
  if (!part) return;
  const current = new Audio(fileFor(wordId, part));
  player = current;
  current.onended = () => setTimeout(() => { if (player === current) play(wordId, rest); }, config.soundGap);
  current.play().catch((error) => { if (error.name !== 'AbortError') console.error('Could not play the sound:', error); });
}
