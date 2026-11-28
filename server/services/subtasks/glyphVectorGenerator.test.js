const assert = require('node:assert/strict');
const test = require('node:test');

const glyphPaths = require('./baybayinGlyphPaths.json').glyphs;
const { transliterateText } = require('./transliterationEngine');

test('glyph data contains distinct vectors for all supported Baybayin base glyphs', () => {
  const paths = Object.values(glyphPaths);

  assert.equal(paths.length, 17);
  assert.equal(new Set(paths).size, paths.length);
  assert.ok(paths.every((path) => path.startsWith('M ') && path.endsWith('Z')));

  const transliterated = transliterateText(
    'a i u ba ka da ga ha la ma na nga pa sa ta wa ya',
    { rvol: 1, rspeed: 1 }
  );
  assert.ok(transliterated.glyphMap.every((glyph) => glyph.vectorPath));
});

test('prosody metrics scale the vector and provide corresponding stroke modifiers', () => {
  const baseline = transliterateText('ba', { rvol: 1, rspeed: 0.95 }).glyphMap[0];
  const scaled = transliterateText('ba', {
    metrics: { r_vol: 1.25, r_speed: 0.95, feedrate: 1425 },
  }).glyphMap[0];

  assert.notEqual(scaled.svgPath, scaled.vectorPath);
  assert.notEqual(scaled.svgPath, baseline.svgPath);
  assert.equal(scaled.rvol, 1.25);
  assert.equal(scaled.rspeed, 0.95);
  assert.equal(scaled.strokeModifiers.strokeWidthMm, 2.125);
  assert.equal(scaled.strokeModifiers.strokeHeightMm, 50);
  assert.equal(scaled.strokeModifiers.feedrateMmPerMin, 1425);
  assert.equal(scaled.coordinates.width, 50);
});

test('speech speed changes feedrate without distorting the Baybayin glyph', () => {
  const slow = transliterateText('ba', { rvol: 1, rspeed: 0.7 }).glyphMap[0];
  const fast = transliterateText('ba', { rvol: 1, rspeed: 1.5 }).glyphMap[0];

  assert.equal(slow.svgPath, fast.svgPath);
  assert.equal(slow.strokeModifiers.feedrateMmPerMin, 1050);
  assert.equal(fast.strokeModifiers.feedrateMmPerMin, 2250);
});

test('kudlit marks are included in the output path and have placement coordinates', () => {
  const glyph = transliterateText('bu', { rvol: 1, rspeed: 1 }).glyphMap[0];

  assert.equal(glyph.kudlitType, 'BOTTOM_DOT');
  assert.ok(glyph.svgPath.split('M ').length > glyph.vectorPath.split('M ').length);
  assert.deepEqual(glyph.coordinates.kudlit, { type: 'BOTTOM_DOT', x: 20, y: 37.5 });
});
