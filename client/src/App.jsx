import useAudioRecorder from './hooks/useAudioRecorder.js';
import PushToTalkButton from './components/kiosk/PushToTalkButton.jsx';
import AudioVisualizerCanvas from './components/kiosk/AudioVisualizerCanvas.jsx'; //ADDED: the new waveform component

function App() {
  const {
    isRecording,
    audioURL,
    error,
    stream, //ADDED: the microphone stream from the hook
    startRecording,
    stopRecording,
    clearRecording,
  } = useAudioRecorder();

  // Record again
  function handleRedo() {
    clearRecording();
    startRecording();
  }

  // Remove the recording
  function handleClear() {
    clearRecording();
  }

  return (
    <main className="dashboard">

      {/* HEADER */}
      <header className="dashboard-header">
        <div className="brand">

          {/* Empty logo box */}
          <div className="brand-icon"></div>

          <div>
            <h1>BAKAS</h1>
            <p>VOICE-SCULPTED CALLIGRAPHY</p>
          </div>
        </div>

        <div className="header-status">
          <span
            className={`status-dot ${isRecording ? 'recording-dot' : ''}`}
          ></span>

          {isRecording ? 'RECORDING' : 'READY'}
        </div>
      </header>

      {/* RECORDING INTERFACE */}
      <section className="recorder-container">
        <div className="recorder-card">

          <div className="card-heading">
            <span className="card-label">VOICE RECORDER</span>

            <span className="live-indicator">
              <span
                className={`status-dot ${isRecording ? 'recording-dot' : ''}`}
              ></span>

              {isRecording ? 'LIVE' : 'STANDBY'}
            </span>
          </div>

          {/* MICROPHONE AREA */}
          <div className={`microphone-area ${isRecording ? 'active' : ''}`}>

            {/* FLOATING BAYBAYIN CHARACTERS */}
            <span className="particle particle-one">ᜊ</span>
            <span className="particle particle-two">ᜃ</span>
            <span className="particle particle-three">ᜋ</span>
            <span className="particle particle-four">ᜎ</span>
            <span className="particle particle-five">ᜐ</span>
            <span className="particle particle-six">ᜆ</span>

            {/* ANIMATED RINGS */}
            <div className="mic-ring ring-one"></div>
            <div className="mic-ring ring-two"></div>
            <div className="mic-ring ring-three"></div>

            {/* MICROPHONE ICON */}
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

          {/* RECORDING STATUS */}
          <div className="recording-information">
            <h2>
              {isRecording ? 'Listening...' : 'Ready to record'}
            </h2>

            <p>
              {isRecording
                ? 'Speak clearly into the microphone.'
                : 'Tap the button below to start speaking.'}
            </p>
          </div>

          {/* AUDIO VISUALIZER */}
          {/* ADDED: Show the visualizer only when recording */}
          <AudioVisualizerCanvas stream={stream} isRecording={isRecording} />

          {/* START AND STOP BUTTON */}
          <PushToTalkButton
            isRecording={isRecording}
            onStart={startRecording}
            onStop={stopRecording}
          />

          {/* ERROR MESSAGE */}
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {/* AUDIO PLAYBACK */}
          {audioURL && !isRecording && (
            <div className="playback-section">

              <div className="playback-heading">
                <span>Recorded Audio</span>
                <span className="audio-status">COMPLETED</span>
              </div>

              <audio
                className="audio-player"
                controls
                src={audioURL}
              />

              {/* REDO AND CLEAR BUTTONS */}
              <div className="recording-actions">

                <button
                  className="action-button redo-button"
                  onClick={handleRedo}
                >
                  REDO
                </button>

                <button
                  className="action-button clear-button"
                  onClick={handleClear}
                >
                  CLEAR
                </button>

              </div>
            </div>
          )}

        </div>

        {/* FOOTER */}
        <p className="footer-note">
          BAKAS <span>•</span> INTERACTIVE BAYBAYIN EXPERIENCE
        </p>

      </section>
    </main>
  );
}

export default App;



