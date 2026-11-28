const GLYPH_PATHS = require('./baybayinGlyphPaths.json').glyphs;

const DEFAULT_RVOL = 1;
const DEFAULT_RSPEED = 1;
const BASE_FEEDRATE = 1500;
const MIN_FEEDRATE = 1000;
const MAX_FEEDRATE = 2500;
const BASE_GLYPH_HEIGHT_MM = 40;
const VIEWBOX_WIDTH = 64;
const VIEWBOX_HEIGHT = 64;
const GLYPH_ADVANCE = 64;
const BASE_STROKE_WIDTH_MM = 1.7;

const KUDLIT_PATHS = Object.freeze({
  TOP_DOT: 'M 32 1.5 C 33.381 1.5 34.5 2.619 34.5 4 C 34.5 5.381 33.381 6.5 32 6.5 C 30.619 6.5 29.5 5.381 29.5 4 C 29.5 2.619 30.619 1.5 32 1.5 Z',
  BOTTOM_DOT: 'M 32 57.5 C 33.381 57.5 34.5 58.619 34.5 60 C 34.5 61.381 33.381 62.5 32 62.5 C 30.619 62.5 29.5 61.381 29.5 60 C 29.5 58.619 30.619 57.5 32 57.5 Z',
  VIRAMA_CROSS: 'M 28 55 L 36 63 M 36 55 L 28 63',
});

const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
const round = (value, places = 3) => {
  const factor = 10 ** places;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

function finiteMetric(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeMetrics(metrics = {}) {
  const safeMetrics = metrics && typeof metrics === 'object' ? metrics : {};
  const nested = safeMetrics.metrics && typeof safeMetrics.metrics === 'object'
    ? safeMetrics.metrics
    : {};
  const rvol = clamp(
    finiteMetric(
      safeMetrics.rvol ?? safeMetrics.Rvol ?? safeMetrics.r_vol ?? nested.r_vol ?? nested.rvol,
      DEFAULT_RVOL
    ),
    0.5,
    1.5
  );
  const rspeed = clamp(
    finiteMetric(
      safeMetrics.rspeed ?? safeMetrics.Rspeed ?? safeMetrics.r_speed ?? nested.r_speed ?? nested.rspeed,
      DEFAULT_RSPEED
    ),
    0.7,
    1.5
  );
  const rawFeedrate = safeMetrics.feedrate
    ?? safeMetrics.calculatedFeedrate
    ?? nested.feedrate
    ?? nested.calculatedFeedrate;
  const feedrate = Math.round(clamp(
    finiteMetric(rawFeedrate, BASE_FEEDRATE * rspeed),
    MIN_FEEDRATE,
    MAX_FEEDRATE
  ));

  return { rvol: round(rvol), rspeed: round(rspeed), feedrate };
}

function transformPath(path, scale) {
  const tokens = typeof path === 'string'
    ? path.match(/[A-Za-z]|[-+]?(?:\d*\.)?\d+(?:[eE][-+]?\d+)?/g)
    : null;

  if (!tokens) throw new TypeError('Glyph vector path must be a non-empty SVG path string.');

  const commandArguments = { M: 2, L: 2, C: 6, Z: 0 };
  const output = [];
  let command = null;
  let index = 0;

  while (index < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[index])) {
      command = tokens[index++];
      if (!Object.prototype.hasOwnProperty.call(commandArguments, command)) {
        throw new Error(`Unsupported SVG path command: ${command}`);
      }
      output.push(command);
      continue;
    }

    if (!command) throw new Error('SVG path coordinates must follow a path command.');
    const argumentCount = commandArguments[command];
    if (argumentCount === 0 || index + argumentCount > tokens.length) {
      throw new Error(`Invalid SVG path data for command ${command}.`);
    }

    const values = tokens.slice(index, index + argumentCount).map(Number);
    if (values.some((value) => !Number.isFinite(value))) {
      throw new Error('SVG path coordinates must be finite numbers.');
    }

    for (let coordinate = 0; coordinate < values.length; coordinate += 2) {
      output.push(round(values[coordinate] * scale), round(values[coordinate + 1] * scale));
    }
    index += argumentCount;

    if (command === 'M') command = 'L';
  }

  return output.join(' ');
}

/**
 * Generate millimeter-scaled SVG paths and plotter modifiers for glyph entries.
 * Rvol scales glyph dimensions and stroke width; Rspeed controls feedrate.
 *
 * @param {object[]|object} glyphMap Baybayin glyph entries.
 * @param {object} metrics Computed prosody metrics.
 * @returns {object[]} Glyph entries with local and layout-ready SVG paths.
 */
function generateGlyphCoordinates(glyphMap, metrics = {}) {
  const entries = Array.isArray(glyphMap)
    ? glyphMap
    : glyphMap && typeof glyphMap === 'object'
      ? [glyphMap]
      : null;

  if (!entries) throw new TypeError('glyphMap must be a glyph entry or an array of glyph entries.');

  const { rvol, rspeed, feedrate } = normalizeMetrics(metrics);
  const coordinateScale = (BASE_GLYPH_HEIGHT_MM / VIEWBOX_HEIGHT) * rvol;
  const strokeWidthMm = round(BASE_STROKE_WIDTH_MM * rvol, 3);
  const strokeHeightMm = round(BASE_GLYPH_HEIGHT_MM * rvol, 2);

  return entries.map((entry, index) => {
    if (!entry || typeof entry !== 'object') {
      throw new TypeError(`glyphMap entry at index ${index} must be an object.`);
    }

    const vectorPath = entry.vectorPath || GLYPH_PATHS[entry.baseGlyph];
    if (!vectorPath) {
      throw new Error(`No Baybayin vector path is defined for glyph "${entry.baseGlyph || ''}".`);
    }

    const kudlitPath = KUDLIT_PATHS[entry.kudlitType] || '';
    const svgPath = [
      transformPath(vectorPath, coordinateScale),
      kudlitPath ? transformPath(kudlitPath, coordinateScale) : '',
    ].filter(Boolean).join(' ');
    const cellWidthMm = round(GLYPH_ADVANCE * coordinateScale, 3);
    const cellHeightMm = round(VIEWBOX_HEIGHT * coordinateScale, 3);
    const x = round(index * cellWidthMm, 3);
    const y = 0;
    const coordinates = {
      x,
      y,
      width: cellWidthMm,
      height: cellHeightMm,
      scaleX: round(coordinateScale, 5),
      scaleY: round(coordinateScale, 5),
      viewBox: `0 0 ${cellWidthMm} ${cellHeightMm}`,
    };

    if (kudlitPath) {
      const markCenterY = entry.kudlitType === 'TOP_DOT' ? 4
        : entry.kudlitType === 'BOTTOM_DOT' ? 60
          : 59;
      coordinates.kudlit = {
        type: entry.kudlitType,
        x: round(x + 32 * coordinateScale, 3),
        y: round(y + markCenterY * coordinateScale, 3),
      };
    }

    return {
      ...entry,
      vectorPath,
      vectorViewBox: `0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`,
      kudlitPath,
      svgPath,
      rvol,
      rspeed,
      scaleX: rvol,
      scaleY: rvol,
      strokeWidth: strokeWidthMm,
      strokeHeight: strokeHeightMm,
      strokeWidthMm,
      strokeHeightMm,
      strokeModifiers: {
        strokeWidth: strokeWidthMm,
        strokeWidthMm,
        strokeHeight: strokeHeightMm,
        strokeHeightMm,
        scaleX: rvol,
        scaleY: rvol,
        feedrate,
        feedrateMmPerMin: feedrate,
      },
      strokeModifier: {
        width: strokeWidthMm,
        height: strokeHeightMm,
      },
      coordinates,
    };
  });
}

module.exports = { generateGlyphCoordinates };
