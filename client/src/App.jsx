
import KioskShell from './components/kiosk/KioskShell.jsx';
import PublicGalleryPage from './pages/PublicGalleryPage.jsx';
import { processBakasKioskAudio } from './services/api.js'; 

function App() {

  // Check if the browser URL ends with "/gallery"
  if (window.location.pathname === '/gallery') {
    return <PublicGalleryPage />;
  }
  
  const handleBackendIntegration = async (audioBlob) => {
    const sessionId = "123e4567-e89b-12d3-a456-426614174000"; // FOR TESTING ONLY

    const transcript = "ako ay si"; // FOR TESTING ONLY

    const kioskData = await processBakasKioskAudio(audioBlob, sessionId, transcript);

    console.log("RAW BACKEND PAYLOAD:", kioskData);

    return {
      transcript: kioskData.text || transcript, 
      syllables: (kioskData.syllableBreakdown || []).map(s => s.text), 
      tokens: (kioskData.baybayin || []).map(b => ({
        syllable: b.syllable,
        glyph: b.baseGlyph,
      }))
    };
  };

  return <KioskShell onRecordingComplete={handleBackendIntegration} />;
}

export default App;