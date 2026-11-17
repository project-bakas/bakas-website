/**
 * Tagalog -> Baybayin transliteration pipeline (BW-27): parser + Express handler in one file.
 *
 * Pipeline:
 *   text -> normalize -> split words -> respell loan letters -> tokenize ("ng" = 1 unit)
 *        -> syllabify (V / CV / final C) -> lookup glyph + kudlit -> { syllables, glyphMap }
 *
 * Example: "Mabuhay Biñan" -> ["ma", "bu", "ha", "y", "bi", "ña", "n"]
 */

// Matches the kudlitType enum in docs/openapi.yaml
const KUDLIT = Object.freeze({
  NONE: 'NONE', //                 base sound (a)
  TOP_DOT: 'TOP_DOT', //           e / i
  BOTTOM_DOT: 'BOTTOM_DOT', //     o / u
  VIRAMA_CROSS: 'VIRAMA_CROSS', // pamudpod: final consonant, vowel cancelled
});

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

// Vowel letter -> kudlit placed on a consonant glyph
const VOWEL_KUDLIT = {
  a: KUDLIT.NONE,
  e: KUDLIT.TOP_DOT,
  i: KUDLIT.TOP_DOT,
  o: KUDLIT.BOTTOM_DOT,
  u: KUDLIT.BOTTOM_DOT,
};

// Stand-alone vowel -> independent Baybayin vowel glyph (e folds into i, o into u)
const VOWEL_GLYPH = { a: 'a', e: 'i', i: 'i', o: 'u', u: 'u' };

// Consonant -> base glyph (the "<consonant>a" character).
// Baybayin has no "ra", so r borrows the "da" glyph.
const CONSONANT_GLYPH = {
  b: 'ba',
  k: 'ka',
  d: 'da',
  r: 'da',
  g: 'ga',
  h: 'ha',
  l: 'la',
  m: 'ma',
  n: 'na',
  ng: 'nga', // "ng" is a single consonant unit
  p: 'pa',
  s: 'sa',
  t: 'ta',
  w: 'wa',
  y: 'ya',
};

// TODO: replace with the real stroke data once the glyph vectors are designed.
// The plotter/G-code compiler will read these. Placeholder = the example path from openapi.yaml.
const PLACEHOLDER_PATH = 'M 10 20 C 20 40, 40 40, 50 20';
const GLYPH_PATHS = Object.fromEntries(
  [...new Set([...Object.values(VOWEL_GLYPH), ...Object.values(CONSONANT_GLYPH)])].map(
    (glyph) => [glyph, PLACEHOLDER_PATH]
  )
);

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

/** Look up the glyph entries for one syllable (usually 1, 2 for ñ). */
function toGlyphEntries({ text, consonant, vowel }) {
  const entry = (baseGlyph, kudlitType) => ({
    syllable: text,
    baseGlyph,
    kudlitType,
    vectorPath: GLYPH_PATHS[baseGlyph],
  });

  // Stand-alone vowel
  if (consonant === null) return [entry(VOWEL_GLYPH[vowel], KUDLIT.NONE)];

  const kudlit = vowel ? VOWEL_KUDLIT[vowel] : KUDLIT.VIRAMA_CROSS;

  // ñ has no glyph of its own: it is "ny" -> na + virama, then ya carries the vowel
  if (consonant === 'ñ') return [entry('na', KUDLIT.VIRAMA_CROSS), entry('ya', kudlit)];

  return [entry(CONSONANT_GLYPH[consonant], kudlit)];
}

/**
 * Transliterate Tagalog text.
 * @param {string} text
 * @returns {{ syllables: string[], glyphMap: object[] }}
 */
function transliterateText(text) {
  const words = normalize(text)
    .split(/[^a-zñ]+/)
    .filter(Boolean);
  const parsed = words.flatMap(syllabifyWord);
  return {
    syllables: parsed.map((s) => s.text),
    glyphMap: parsed.flatMap(toGlyphEntries),
  };
}

// ---------------------------------------------------------------------------
// Express handler
// ---------------------------------------------------------------------------

// POST /api/transcribe  (BW-27)
// Body: { transcript: string, language?: "tl" }
const transliterate = (req, res) => {
  try {
    const { transcript, language = 'tl' } = req.body || {};

    if (typeof transcript !== 'string' || !transcript.trim()) {
      return res.status(400).json({ status: 'error', message: 'transcript is required' });
    }
    if (language !== 'tl') {
      return res.status(400).json({ status: 'error', message: 'only language "tl" is supported' });
    }

    const { syllables, glyphMap } = transliterateText(transcript);
    if (syllables.length === 0) {
      return res
        .status(422)
        .json({ status: 'error', message: 'transcript has no transliterable letters' });
    }

    return res.status(200).json({ status: 'success', syllables, glyphMap });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
};

module.exports = { transliterate, transliterateText };