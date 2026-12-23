// Latin spelling in the style of the first pack: γυναίκα → yinéka, ευχαριστώ → efharistó.
const VOWELS = {
  αι: 'e', ει: 'i', οι: 'i', υι: 'i', ου: 'ou', α: 'a', ε: 'e', η: 'i', ι: 'i', ο: 'o', υ: 'i', ω: 'o',
};
const CONSONANTS = {
  β: 'v', γ: 'g', δ: 'd', ζ: 'z', θ: 'th', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'ks', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', φ: 'f', χ: 'h', ψ: 'ps',
};
const ACUTE = '\u0301';
const DIAERESIS = '\u0308';

export function toLatin(greek) {
  return greek.toLowerCase().split(' ').map(oneWord).join(' ').normalize('NFC');
}

function oneWord(word) {
  // Each letter with its marks: τσάι → τ σ ά ι
  const letters = [...word.normalize('NFD').matchAll(/(\p{L})(\p{M}*)/gu)].map(([, base, marks]) => ({ base, marks }));
  const at = (i) => letters[i]?.base ?? '';
  let out = '';

  for (let i = 0; i < letters.length; i += 1) {
    const { base, marks } = letters[i];
    const next = letters[i + 1];
    const pair = base + at(i + 1);
    // An accent on the first letter, or a diaeresis on the second, means two separate vowels.
    const joined = next && !marks && !next.marks.includes(DIAERESIS);
    const accent = joined && next.marks.includes(ACUTE) ? ACUTE : '';

    if (joined && ['αυ', 'ευ'].includes(pair)) {
      const voiceless = i + 2 === letters.length || 'θκξπστφχψ'.includes(at(i + 2));
      out += VOWELS[base] + accent + (voiceless ? 'f' : 'v');
      i += 1;
    } else if (joined && VOWELS[pair]) {
      out += pair === 'ου' ? `ou${accent}` : VOWELS[pair] + accent;
      i += 1;
    } else if (VOWELS[base]) {
      out += VOWELS[base] + (marks.includes(ACUTE) ? ACUTE : '');
    } else if (pair === 'μπ' || pair === 'ντ' || pair === 'γκ') {
      out += (i === 0 ? '' : { μπ: 'm', ντ: 'n', γκ: 'n' }[pair]) + { μπ: 'b', ντ: 'd', γκ: 'g' }[pair];
      i += 1;
    } else if (pair === 'γγ') {
      out += at(i + 2) === 'ν' ? 'g' : 'ng';
      i += 1;
    } else if (base === 'γ' && (/^[ειηυ]/.test(at(i + 1)) || ['αι', 'οι'].includes(at(i + 1) + at(i + 2)))) {
      out += 'y';
    } else {
      out += CONSONANTS[base] ?? base;
    }
  }
  return out;
}
