export async function processBakasKioskAudio(audioBlob, sessionId, transcript) {
    const formData = new FormData();
    formData.append('audioFile', audioBlob, 'kiosk-recording.wav'); 
    formData.append('sessionId', sessionId);
    formData.append('transcript', transcript);

    try {
        const response = await fetch('http://localhost:5000/api/kioskMain/process', {
            method: 'POST',
            body: formData, 
        });
        
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || `Backend error: ${response.status}`);
        }
        
        return result.data; 
    } catch (error) {
        console.error("Kiosk API connection failed:", error);
        throw error;
    }
}

// NEW: Fetches saved Baybayin artworks for the public gallery
export async function fetchPublicGallery() {
  try {
    const response = await fetch('http://localhost:5000/api/gallery');
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || `Backend error: ${response.status}`);
    }

    return result.data;
  } catch (error) {
    console.error("Gallery API not ready yet, using fallback:", error);
    throw error;
  }
}