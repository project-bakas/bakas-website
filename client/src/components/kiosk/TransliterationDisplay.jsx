import React from 'react';
import { useKioskState } from '../../context/KioskStateContext';

export default function TransliterationDisplay({
  transcript: propTranscript,
  syllables: propSyllables,
  tokens: propTokens,
  onReRecord,
  onApprove,
}) {
  const context = useKioskState?.() || {};

  const transcript = propTranscript ?? context.transcript ?? '';
  const rawSyllables = propSyllables ?? context.syllables ?? [];
  const tokens = propTokens ?? context.baybayinTokens ?? context.tokens ?? [];

  const handleReRecord = () => {
    if (onReRecord) return onReRecord();
    if (context.resetToIdle) return context.resetToIdle();
    if (context.setState) return context.setState('IDLE');
  };

  const handleApprove = () => {
    if (onApprove) return onApprove();
    if (context.sendToPlotter) return context.sendToPlotter();
    if (context.approveTransliteration) return context.approveTransliteration();
  };

  const cards =
    tokens.length > 0 && typeof tokens[0] === 'object'
      ? tokens
      : rawSyllables.map((syl, idx) => ({
          syllable: syl,
          glyph: tokens[idx] || '',
        }));

  return (
    <div className="transliteration-display">
      <div className="transcript-box">
        <span className="transcript-caption">Tagalog Transcript</span>
        <h1 className="transcript-raw">"{transcript}"</h1>
      </div>

      <div className="syllable-cards-row" role="list" aria-label="Baybayin Syllable Breakdown">
        {cards.map((item, index) => (
          <div key={`${item.syllable}-${index}`} className="syllable-card" role="listitem">
            <span className="syllable-glyph" lang="tl-Tglg">
              {item.glyph}
            </span>
            <span className="syllable-latin">{item.syllable}</span>
          </div>
        ))}
      </div>

      <div className="kiosk-actions">
        <button
          type="button"
          className="kiosk-action-btn secondary"
          onClick={handleReRecord}
        >
          Re-record
        </button>
        <button
          type="button"
          className="kiosk-action-btn primary"
          onClick={handleApprove}
        >
          Approve &amp; Send to Plotter
        </button>
      </div>
    </div>
  );
} 