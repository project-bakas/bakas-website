const GLYPH_CHARACTERS = {
  a: 'ᜀ',
  i: 'ᜁ',
  u: 'ᜂ',
  ka: 'ᜃ',
  ga: 'ᜄ',
  nga: 'ᜅ',
  ta: 'ᜆ',
  da: 'ᜇ',
  na: 'ᜈ',
  pa: 'ᜉ',
  ba: 'ᜊ',
  ma: 'ᜋ',
  ya: 'ᜌ',
  la: 'ᜎ',
  wa: 'ᜏ',
  sa: 'ᜐ',
  ha: 'ᜑ',
};

const KUDLIT_LABELS = {
  NONE: 'a vowel',
  TOP_DOT: 'e or i vowel',
  BOTTOM_DOT: 'o or u vowel',
  VIRAMA_CROSS: 'cancelled vowel',
};

function clamp(value, min, max, fallback) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}


export default function VectorGlyphRenderer({ glyph = {}, metrics = {} }) {
  const baseGlyph = glyph.baseGlyph || glyph.glyph || glyph.character || '';
  const kudlitType = glyph.kudlitType || 'NONE';
  const volume = clamp(metrics.r_vol ?? metrics.rvol, 0.5, 1.8, 1);
  const speed = clamp(metrics.r_speed ?? metrics.rspeed, 0.7, 1.5, 1);
  const speedScale = 0.85 + ((speed - 0.7) / 0.8) * 0.3;
  const strokeWidth = 2 + ((volume - 0.5) / 1.3) * 5;
  const transform = `matrix(${speedScale} 0 0 ${speedScale} 15 10)`;
  const label = `Baybayin ${baseGlyph || 'glyph'}, ${KUDLIT_LABELS[kudlitType] || 'no kudlit'}`;

  return (
    <svg
      className="vector-glyph-renderer"
      viewBox="0 0 100 100"
      role="img"
      aria-label={label}
      focusable="false"
    >
      {glyph.vectorPath ? (
        <path
          d={glyph.vectorPath}
          transform={transform}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <text
          x="50"
          y="62"
          textAnchor="middle"
          fill="currentColor"
          fontSize="52"
        >
          {GLYPH_CHARACTERS[baseGlyph] || baseGlyph}
        </text>
      )}

      {kudlitType === 'TOP_DOT' && (
        <circle cx="55" cy="27" r={strokeWidth * 0.7} fill="currentColor" />
      )}
      {kudlitType === 'BOTTOM_DOT' && (
        <circle cx="55" cy="76" r={strokeWidth * 0.7} fill="currentColor" />
      )}
      {kudlitType === 'VIRAMA_CROSS' && (
        <path
          d="M47 70 L63 84 M63 70 L47 84"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}