import { useKioskState } from '../../context/KioskStateContext.jsx';
// The configured ESLint rules do not recognize JSX element references.
// eslint-disable-next-line no-unused-vars
import VectorGlyphRenderer from './VectorGlyphRenderer.jsx';

export default function TransliterationDisplay({
  transcript: propTranscript,
  syllables: propSyllables,
  tokens: propTokens,
  onReRecord,
  onApprove,
}) {
  const context = useKioskState();
  const transcript = propTranscript ?? context.transcript;
  const syllables = propSyllables ?? context.syllables;
  const tokens = propTokens ?? context.tokens;
  const metrics = context.metrics;

  const cards =
    tokens.length > 0 && typeof tokens[0] === 'object'
      ? tokens
      : syllables.map((syllable, index) => ({
          syllable,
          glyph: tokens[index] || '',
        }));

  return (
    <div className="transliteration-display">
      <div className="transcript-box">
        <span className="transcript-caption">Tagalog Transcript</span>
        <h1 className="transcript-raw">“{transcript}”</h1>
      </div>

      {cards.length > 0 ? (
        <div
          className="syllable-cards-row"
          role="list"
          aria-label="Baybayin syllable breakdown"
        >
          {cards.map((item, index) => (
            <div
              key={`${item.syllable}-${index}`}
              className="syllable-card"
              role="listitem"
            >
              <span className="syllable-glyph">
                <VectorGlyphRenderer glyph={item} metrics={metrics} />
              </span>
              <span className="syllable-latin">{item.syllable}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="transliteration-empty">
          No syllable or Baybayin character data was returned.
        </p>
      )}

      {context.errorMessage && (
        <p className="kiosk-error" role="alert">
          {context.errorMessage}
        </p>
      )}

      <div className="kiosk-actions">
        <button
          type="button"
          className="kiosk-action-btn secondary"
          onClick={onReRecord || context.resetToIdle}
        >
          Re-record
        </button>
        <button
          type="button"
          className="kiosk-action-btn primary"
          onClick={onApprove || context.sendToPlotter}
        >
          Approve &amp; Send to Plotter
        </button>
      </div>
    </div>
  );
}