import { useEffect, useState } from 'react';
import { useKioskState } from '../../context/KioskStateContext.jsx';
import VectorGlyphRenderer from './VectorGlyphRenderer.jsx';

export default function DigitalPreviewModal() {
  const { transcript, tokens, prosody, audioUrl, resetToIdle } = useKioskState();

  const [isPlotting, setIsPlotting] = useState(false);
  const [progress, setProgress] = useState(0);

  const volume = prosody?.volume || 78;
  const cadence = prosody?.cadence || 65;

  useEffect(() => {
    if (!isPlotting) return;

    const timer = setInterval(() => {
      setProgress((oldProgress) => {
        if (oldProgress >= 100) {
          clearInterval(timer);
          return 100;
        }
        return oldProgress + 20;
      });
    }, 800);

    return () => clearInterval(timer);
  }, [isPlotting]);

  if (isPlotting) {
    return (
      <div className="plotting-card">
        <span className="preview-eyebrow">ESP32 XY-PLOTTER</span>
        <h2 className="plotting-title">
          {progress < 100 ? 'Plotting on Paper...' : 'Printing Complete!'}
        </h2>
        <p className="plotting-subtitle">
          {progress < 100
            ? 'Please wait while the ESP32 draws your Baybayin strokes.'
            : 'Your Baybayin calligraphy sheet is ready.'}
        </p>

        <div className="plot-progress-track">
          <div
            className="plot-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="plot-percentage">{progress}%</p>

        <button
          type="button"
          className="kiosk-action-btn secondary"
          onClick={() => {
            setIsPlotting(false);
            setProgress(0);
            resetToIdle();
          }}
        >
          Done (Back to Microphone)
        </button>
      </div>
    );
  }

  return (
    <div className="preview-screen-container">
      <div className="preview-header-box">
        <span className="preview-eyebrow">DIGITAL PREVIEW &amp; CONFIRMATION</span>
        <h1 className="preview-transcript">“{transcript}”</h1>
      </div>

      <div className="preview-grid">
        <div className="preview-card">
          <span className="card-section-label">SCULPTED BAYBAYIN GLYPH</span>
          <VectorGlyphRenderer tokens={tokens} volume={volume} />
        </div>

        <div className="preview-side-column">
          <div className="preview-card">
            <span className="card-section-label">ACOUSTIC METRICS PANEL</span>

            <div className="metric-item">
              <div className="metric-header">
                <span>Volume</span>
                <span>{volume}%</span>
              </div>
              <div className="metric-bar-bg">
                <div
                  className="metric-bar-fill"
                  style={{ width: `${volume}%` }}
                />
              </div>
            </div>

            <div className="metric-item">
              <div className="metric-header">
                <span>Cadence</span>
                <span>{cadence}%</span>
              </div>
              <div className="metric-bar-bg">
                <div
                  className="metric-bar-fill cadence"
                  style={{ width: `${cadence}%` }}
                />
              </div>
            </div>
          </div>

          <div className="preview-card">
            <span className="card-section-label">AUDIO PLAYBACK REPLAY</span>
            <audio controls src={audioUrl} className="kiosk-audio-player" />
          </div>
        </div>
      </div>

      <div className="kiosk-actions">
        <button
          type="button"
          className="kiosk-action-btn secondary"
          onClick={resetToIdle}
        >
          Re-record
        </button>
        <button
          type="button"
          className="kiosk-action-btn primary"
          onClick={() => {
            setProgress(0);
            setIsPlotting(true);
          }}
        >
          Print to Paper
        </button>
      </div>
    </div>
  );
}