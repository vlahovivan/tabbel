// Finds a word inside its sentence, also when its ending or accent differs (χρόνος, χρόνο).
const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('ς', 'σ');

function sharedStart(a, b) {
  let n = 0;
  while (n < a.length && a[n] === b[n]) n += 1;
  return n;
}

// Returns [before, match, after], or null when the word isn't there.
export function splitSentence(sentence, word) {
  const tokens = [...sentence.matchAll(/[\p{L}\p{M}]+/gu)];
  const target = word.split(' ').map(plain);

  for (let i = 0; i + target.length <= tokens.length; i += 1) {
    if (target.every((part, j) => plain(tokens[i + j][0]) === part)) {
      const end = tokens[i + target.length - 1];
      return cut(sentence, tokens[i].index, end.index + end[0].length);
    }
  }
  if (target.length > 1) return null;

  let best = null;
  for (const token of tokens) {
    const shared = sharedStart(plain(token[0]), target[0]);
    if (shared >= 3 && shared >= target[0].length - 2 && shared > (best?.shared ?? 0)) best = { token, shared };
  }
  return best && cut(sentence, best.token.index, best.token.index + best.token[0].length);
}

const cut = (text, start, end) => [text.slice(0, start), text.slice(start, end), text.slice(end)];
