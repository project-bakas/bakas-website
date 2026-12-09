import KioskShell from './components/kiosk/KioskShell.jsx';
// import { processBakasKioskAudio } from './services/api.js'; // Uncomment when backend is ready

function App() {
  const handleBackendIntegration = async (audioBlob) => {
    // Simulates a 1-second backend delay so you can test the flow without a server
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // DUMMY DATA FOR FRONTEND TESTING
    return {
      transcript: 'Ako si James',
      syllables: ['a', 'ko', 'si', 'dya', 'mes'],
      tokens: [
        { syllable: 'a', glyph: 'ᜀ' },
        { syllable: 'ko', glyph: 'ᜃᜓ' },
        { syllable: 'si', glyph: 'ᜐᜒ' },
        { syllable: 'dya', glyph: 'ᜇ᜔ᜌ' },
        { syllable: 'mes', glyph: 'ᜋᜒᜐ᜔' },
      ],
      prosody: {
        volume: 78,
        cadence: 65,
      },
    };
  };

  return <KioskShell onRecordingComplete={handleBackendIntegration} />;
}

export default App;