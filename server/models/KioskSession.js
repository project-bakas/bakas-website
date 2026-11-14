const { getSupabaseClient } = require('../config/db');

const localSessions = new Map();

async function upsertActiveAudioSession({ sessionId, filePath, durationSeconds, sampleRateHz }) {
	const useLocalMode = process.env.NODE_ENV !== 'production'
		&& process.env.AUDIO_UPLOAD_LOCAL_MODE !== 'false';

	if (useLocalMode) {
		localSessions.set(sessionId, {
			id: sessionId,
			audio_file_path: filePath,
			duration_seconds: durationSeconds,
			sample_rate_hz: sampleRateHz,
			status: 'active',
		});
		return;
	}

	const { error } = await getSupabaseClient()
		.from('kiosk_sessions')
		.upsert({
			id: sessionId,
			audio_file_path: filePath,
			duration_seconds: durationSeconds,
			sample_rate_hz: sampleRateHz,
			status: 'active',
		}, { onConflict: 'id' });

	if (error) throw error;
}

module.exports = { upsertActiveAudioSession };
