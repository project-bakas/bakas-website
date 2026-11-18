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