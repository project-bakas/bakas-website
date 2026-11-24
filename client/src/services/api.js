const API_BASE_URL = 'http://localhost:5000';

async function requestJson(path, options = {}) {
    const response = await fetch(`${API_BASE_URL}${path}`, options);
    const result = await response.json();

    if (!response.ok) {
        const error = new Error(result.message || `Backend error: ${response.status}`);
        error.status = response.status;
        throw error;
    }

    return result;
}

export async function loginAdmin(username, password, forceTakeover = false) {
    return requestJson('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, forceTakeover }),
    });
}

export async function getAuthSession(token) {
    return requestJson('/api/auth/session', {
        headers: { Authorization: `Bearer ${token}` },
    });
}

export async function logoutAdmin(token) {
    return requestJson('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
    });
}

export async function processBakasKioskAudio(audioBlob, sessionId, transcript, token) {
    const formData = new FormData();
    formData.append('audioFile', audioBlob, 'kiosk-recording.wav');
    formData.append('sessionId', sessionId);
    formData.append('transcript', transcript);

    try {
        const result = await requestJson('/api/kiosk/process', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
        });

        return result.data;
    } catch (error) {
        console.error("Kiosk API connection failed:", error);
        throw error;
    }
}