import { useEffect, useRef } from 'react';
import { KIOSK_STATES, useKioskState } from '../../context/KioskStateContext.jsx';
import useAudioRecorder from '../../hooks/useAudioRecorder.js';
import AudioVisualizerCanvas from './AudioVisualizerCanvas.jsx';
import PushToTalkButton from './PushToTalkButton.jsx';
import DigitalPreviewModal from './DigitalPreviewModal.jsx';

function getGlyphCards(syllables, glyphs) {
  return syllables.map((syllable, index) => {
    const token = Array.isArray(glyphs) ? glyphs[index] : glyphs?.[syllable];
    return {
      syllable:
        token && typeof token === 'object' && token.syllable
          ? token.syllable
          : syllable,
      glyph:
        typeof token === 'string'
          ? token
          : token?.glyph || token?.character || '',
    };
  });
}

export default function KioskShell({ onRecordingComplete }) {
  const {
    kioskState,
    setState,
    setTranscript,
    setSyllables,
    setTokens,
    setProsody,
    setAudioUrl,
    errorMessage,
    setErrorMessage,
    resetToIdle,
  } = useKioskState();
  const {
    isRecording,
    error: recordingError,
    stream,
    startRecording,
    stopRecording,
    clearRecording,
  } = useAudioRecorder();
  const startPromise = useRef(null);
  const recordingRequested = useRef(false);
  const isFinishing = useRef(false);

  useEffect(() => {
    const disableContextMenu = (event) => event.preventDefault();
    document.addEventListener('contextmenu', disableContextMenu);
    return () => document.removeEventListener('contextmenu', disableContextMenu);
  }, []);

  useEffect(() => {
    if (recordingError) {
      setErrorMessage(recordingError);
      setState(KIOSK_STATES.IDLE);
    }
  }, [recordingError, setErrorMessage, setState]);

  function handleStart() {
    if (kioskState !== KIOSK_STATES.IDLE || recordingRequested.current) return;

    recordingRequested.current = true;
    clearRecording();
    setErrorMessage('');
    setState(KIOSK_STATES.RECORDING);

    startPromise.current = startRecording();
    startPromise.current.then((didStart) => {
      if (!didStart) {
        recordingRequested.current = false;
        setState(KIOSK_STATES.IDLE);
      }
    });
  }

  async function handleStop(holdDuration) {
    if (!recordingRequested.current || isFinishing.current) return;
    isFinishing.current = true;

    try {
      if (typeof holdDuration === 'number' && holdDuration < 300) {
        await stopRecording();
        clearRecording();
        setErrorMessage('Press and hold the button while speaking.');
        setState(KIOSK_STATES.IDLE);
        return;
      }

      const didStart = await startPromise.current;
      if (!didStart) return;

      const audioBlob = await stopRecording();

      if (!audioBlob?.size) {
        throw new Error('No audio was captured. Hold the microphone while speaking.');
      }

      setAudioUrl(URL.createObjectURL(audioBlob));

      setState(KIOSK_STATES.TRANSLITERATING);
      setErrorMessage('Recording captured. Preparing your Baybayin preview...');
      if (!onRecordingComplete) return;

      const result = await onRecordingComplete(audioBlob);
      if (!result || typeof result.transcript !== 'string') {
        throw new Error('The transcription service returned an invalid result.');
      }

      const syllables = Array.isArray(result.syllables) ? result.syllables : [];
      const glyphs = result.tokens ?? result.glyphMap ?? result.baybayinTokens ?? [];

      setTranscript(result.transcript);
      setSyllables(syllables);
      setTokens(getGlyphCards(syllables, glyphs));
      if (result.prosody) {
        setProsody(result.prosody);
      }
      setErrorMessage('');
      setState(KIOSK_STATES.PREVIEW);
    } catch (error) {
      setErrorMessage(error.message || 'Unable to process this recording.');
      setState(KIOSK_STATES.IDLE);
    } finally {
      recordingRequested.current = false;
      isFinishing.current = false;
      startPromise.current = null;
    }
  }

  const isListeningPhase =
    kioskState === KIOSK_STATES.IDLE || kioskState === KIOSK_STATES.RECORDING;

  return (
    <main className="kiosk-shell">
      <header className="kiosk-header">
        <span className="kiosk-brand">BAKAS</span>
        <span className={`kiosk-status-pill ${kioskState.toLowerCase()}`}>
          {kioskState}
        </span>
      </header>

      <section className="kiosk-stage" aria-live="polite">
        {isListeningPhase && (
          <div className="kiosk-recording-panel">
            <p className="kiosk-eyebrow">VOICE-SCULPTED CALLIGRAPHY</p>
            <h1 className="kiosk-title">
              {isRecording ? 'Listening to you' : 'Speak in Tagalog'}
            </h1>
            <p className="kiosk-instructions">
              {isRecording
                ? 'Release the button when you are done speaking.'
                : 'Press and hold the microphone while you speak.'}
            </p>
            <div
              className={`microphone-area kiosk-microphone-area ${isRecording ? 'active' : ''}`}
              aria-hidden="true"
            >
              <span className="particle particle-one">ᜊ</span>
              <span className="particle particle-two">ᜃ</span>
              <span className="particle particle-three">ᜋ</span>
              <span className="particle particle-four">ᜎ</span>
              <span className="particle particle-five">ᜐ</span>
              <span className="particle particle-six">ᜆ</span>
              <div className="mic-ring ring-one" />
              <div className="mic-ring ring-two" />
              <div className="mic-ring ring-three" />
              <div className="microphone-circle">
                <svg
                  viewBox="0 0 24 24"
                  className="microphone-icon"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="9" y="2" width="6" height="12" rx="3" />
                  <path d="M5 10v2a7 7 0 0 0 14 0v-2" />
                  <path d="M12 19v3" />
                  <path d="M8 22h8" />
                </svg>
              </div>
            </div>
            <AudioVisualizerCanvas stream={stream} isRecording={isRecording} />
            <PushToTalkButton
              isRecording={kioskState === KIOSK_STATES.RECORDING}
              onStart={handleStart}
              onStop={handleStop}
            />
            {errorMessage && (
              <p className="kiosk-error" role="alert">
                {errorMessage}
              </p>
            )}
          </div>
        )}

        {kioskState === KIOSK_STATES.TRANSLITERATING && (
          <div className="kiosk-loading" role="status">
            <div className="kiosk-spinner" />
            <h1>Preparing your Baybayin preview</h1>
            <p>
              {errorMessage ||
                'Recording captured. Waiting for the transcription service.'}
            </p>
            <button
              type="button"
              className="kiosk-action-btn secondary kiosk-back-button"
              onClick={resetToIdle}
            >
              Back to microphone
            </button>
          </div>
        )}

        {kioskState === KIOSK_STATES.PREVIEW && <DigitalPreviewModal />}
      </section>

      <footer className="kiosk-footer">
        BAKAS <span aria-hidden="true">•</span> INTERACTIVE BAYBAYIN EXPERIENCE
      </footer>
    </main>
  );
}