/**
 * Syllabification engine (BW-27): Tagalog text -> syllables.
 *
 * Shared by:
 *   - transliterationEngine.js (syllables -> Baybayin glyphs)
 *   - the prosody pipeline (needs syllable boundaries and counts)
 *
 * This file knows nothing about Baybayin glyphs, kudlit, or Express.
 *
 * Example: "Mabuhay Biñan" -> ma, bu, ha, y, bi, ña, n
 */

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

/** Lowercase and strip accents (keeping ñ). */
const COMBINING_TILDE = String.fromCharCode(0x303);
const TILDE_N = new RegExp('n' + COMBINING_TILDE, 'g');

function normalize(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(TILDE_N, 'ñ') // n + combining tilde -> ñ
    .replace(/\p{M}/gu, ''); // drop every other accent mark
}

/** Respell letters Baybayin lacks (c, q, f, v, j, z, x) to their Filipino sound. */
function respell(word) {
  let out = '';
  for (let i = 0; i < word.length; i++) {
    const c = word[i];
    const next = word[i + 1];
    switch (c) {
      case 'c':
        if (next === 'h') {
          out += 'ts';
          i++;
        } else {
          out += next === 'e' || next === 'i' ? 's' : 'k';
        }
        break;
      case 'q':
        out += 'k';
        if (next === 'u') i++;
        break;
      case 'f':
        out += 'p';
        break;
      case 'v':
        out += 'b';
        break;
      case 'j':
        out += 'dy';
        break;
      case 'z':
        out += 's';
        break;
      case 'x':
        out += 'ks';
        break;
      default:
        out += c;
    }
  }
  return out;
}

/** Split a word into letter units, treating "ng" as one consonant. */
function tokenize(word) {
  const tokens = [];
  for (let i = 0; i < word.length; i++) {
    if (word[i] === 'n' && word[i + 1] === 'g') {
      tokens.push('ng');
      i++;
    } else {
      tokens.push(word[i]);
    }
  }
  return tokens;
}

/**
 * Syllabify one word into V, CV, or a lone final consonant (a consonant with no vowel after it).
 * Returns [{ text, consonant, vowel }].
 */
function syllabifyWord(word) {
  const tokens = tokenize(respell(word));
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (VOWELS.has(t)) {
      out.push({ text: t, consonant: null, vowel: t });
      continue;
    }
    const next = tokens[i + 1];
    if (next && VOWELS.has(next)) {
      out.push({ text: t + next, consonant: t, vowel: next });
      i++;
    } else {
      out.push({ text: t, consonant: t, vowel: null });
    }
  }
  return out;
}

/**
 * Syllabify Tagalog text (one or many words) into a flat list of syllables.
 * Each syllable is { text, consonant, vowel }; consonant or vowel is null when absent.
 *   "mabuhay" -> ma, bu, ha, y
 * @param {string} text
 * @returns {{ text: string, consonant: string|null, vowel: string|null }[]}
 */
function syllabify(text) {
  return normalize(text)
    .split(/[^a-zñ]+/)
    .filter(Boolean)
    .flatMap(syllabifyWord);
}

module.exports = { syllabify, syllabifyWord };