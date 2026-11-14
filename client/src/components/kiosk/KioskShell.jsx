import React, { useEffect } from 'react';
import { useKioskState } from '../../context/KioskStateContext';
import PushToTalkButton from './PushToTalkButton';
import AudioVisualizerCanvas from './AudioVisualizerCanvas';
import TransliterationDisplay from './TransliterationDisplay';
import '../../assets/styles/kiosk.css'; // Correct relative path to assets/styles/kiosk.css

export default function KioskShell() {
  const { state, kioskState } = useKioskState();
  const activeState = kioskState || state || 'IDLE';

  // BW-30 Step a: Block long-press / right-click context menus across the kiosk screen
  useEffect(() => {
    const disableContextMenu = (e) => e.preventDefault();
    document.addEventListener('contextmenu', disableContextMenu);
    return () => document.removeEventListener('contextmenu', disableContextMenu);
  }, []);

  const isListeningPhase = activeState === 'IDLE' || activeState === 'RECORDING';

  return (
    <main className="kiosk-shell">
      <header className="kiosk-header">
        <span className="kiosk-brand">BAKAS</span>
        <span className="kiosk-status-pill">{activeState}</span>
      </header>

      <section className="kiosk-stage">
        {/* Teammates' components from BW-28 and BW-29 */}
        {isListeningPhase && (
          <>
            <AudioVisualizerCanvas />
            <PushToTalkButton />
          </>
        )}

        {/* BW-30 Step b: Loading state during TRANSLITERATING */}
        {activeState === 'TRANSLITERATING' && (
          <div className="kiosk-loading" role="status" aria-live="polite">
            <div className="kiosk-spinner" />
            <p className="kiosk-loading-text">Transliterating to Baybayin...</p>
          </div>
        )}

        {/* BW-30 Steps c & d: Preview cards and plotter action triggers */}
        {activeState === 'PREVIEW' && <TransliterationDisplay />}
      </section>
    </main>
  );
}