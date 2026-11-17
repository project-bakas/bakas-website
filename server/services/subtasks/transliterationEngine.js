/**
 * Transliteration engine (BW-27): syllables -> Baybayin glyph map.
 *
 * Takes the output of syllabificationEngine and looks up the Baybayin base glyph
 * and kudlit for each syllable. Also holds the POST /api/transcribe handler.
 *
 * Example: "Mabuhay Biñan" -> syllables [ma, bu, ha, y, bi, ña, n] -> glyphMap
 */

const { syllabify } = require('./syllabificationEngine');

// Matches the kudlitType enum in docs/openapi.yaml
const KUDLIT = Object.freeze({
  NONE: 'NONE', //                 base sound (a)
  TOP_DOT: 'TOP_DOT', //           e / i
  BOTTOM_DOT: 'BOTTOM_DOT', //     o / u
  VIRAMA_CROSS: 'VIRAMA_CROSS', // pamudpod: final consonant, vowel cancelled
});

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
 * Transliterate Tagalog text: syllabify it, then look up the glyph for each syllable.
 * @param {string} text
 * @returns {{ syllables: string[], glyphMap: object[] }}
 */
function transliterateText(text) {
  const syllables = syllabify(text);
  return {
    syllables: syllables.map((s) => s.text),
    glyphMap: syllables.flatMap(toGlyphEntries),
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