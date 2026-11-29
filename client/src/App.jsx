
import KioskShell from './components/kiosk/KioskShell.jsx';
import { processBakasKioskAudio } from './services/api.js'; 

function App() {
  
  const handleBackendIntegration = async (audioBlob) => {
    const sessionId = "123e4567-e89b-12d3-a456-426614174000"; // FOR TESTING ONLY

    const transcript = "ako ay si"; // FOR TESTING ONLY

    const kioskData = await processBakasKioskAudio(audioBlob, sessionId, transcript);

    console.log("RAW BACKEND PAYLOAD:", kioskData);

    return {
      transcript: kioskData.text || transcript, 
      syllables: (kioskData.syllables || kioskData.syllableBreakdown || []).map(
        (syllable) =>
          typeof syllable === 'string' ? syllable : syllable.text
      ),
      tokens: kioskData.baybayin || [],
      metrics: kioskData.metrics || {},
    };
  };

  return <KioskShell onRecordingComplete={handleBackendIntegration} />;
}

export default App;