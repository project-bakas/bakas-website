export default function VectorGlyphRenderer({ tokens = [], volume = 75 }) {
  const glyphSize = volume > 75 ? '64px' : '50px';

  return (
    <div className="sculpted-canvas">
      <p className="guide-tag">DYNAMICALLY SCULPTED BAYBAYIN</p>

      <div className="sculpted-glyph-row">
        {tokens.map((item, index) => (
          <div key={index} className="sculpted-glyph-unit">
            <span
              className="sculpted-character"
              style={{ fontSize: glyphSize }}
            >
              {item.glyph}
            </span>
            <span className="sculpted-syllable-label">{item.syllable}</span>
          </div>
        ))}
      </div>
    </div>
  );
}