const { getSupabaseClient } = require('../config/db');
const { randomUUID } = require('node:crypto');

const localSessions = new Map();
let activeLocalSession = null;

function useLocalSessionStore() {
	if (process.env.KIOSK_SESSION_LOCAL_MODE === 'true') return true;
	if (process.env.KIOSK_SESSION_LOCAL_MODE === 'false') return false;
	return process.env.NODE_ENV !== 'production';
}

function isUnexpired(session) {
	return session && new Date(session.expiresAt).getTime() > Date.now();
}

async function createLockedSession({ username, expiresAt, forceTakeover = false }) {
	const session = {
		sessionId: randomUUID(),
		username,
		state: 'active',
		createdAt: new Date().toISOString(),
		expiresAt,
	};

	if (useLocalSessionStore()) {
		if (isUnexpired(activeLocalSession) && !forceTakeover) {
			const error = new Error('The kiosk is already signed in on another device.');
			error.code = 'KIOSK_SESSION_LOCKED';
			throw error;
		}
		activeLocalSession = session;
		return session;
	}

	const supabase = getSupabaseClient();
	const now = new Date().toISOString();
	const { error: expireError } = await supabase
		.from('kiosk_admin_sessions')
		.update({ state: 'expired' })
		.eq('state', 'active')
		.lte('expires_at', now);
	if (expireError) throw expireError;

	if (forceTakeover) {
		const { error: revokeError } = await supabase
			.from('kiosk_admin_sessions')
			.update({ state: 'revoked' })
			.eq('state', 'active');
		if (revokeError) throw revokeError;
	} else {
		const { data, error: lookupError } = await supabase
			.from('kiosk_admin_sessions')
			.select('session_id,username,created_at,expires_at')
			.eq('state', 'active')
			.gt('expires_at', new Date().toISOString())
			.maybeSingle();
		if (lookupError) throw lookupError;
		if (data) {
			const error = new Error('The kiosk is already signed in on another device.');
			error.code = 'KIOSK_SESSION_LOCKED';
			throw error;
		}
	}

	const { error } = await supabase.from('kiosk_admin_sessions').insert({
		session_id: session.sessionId,
		username: session.username,
		state: session.state,
		created_at: session.createdAt,
		expires_at: session.expiresAt,
	});
	if (error) {
		if (error.code === '23505') {
			const conflict = new Error('The kiosk is already signed in on another device.');
			conflict.code = 'KIOSK_SESSION_LOCKED';
			throw conflict;
		}
		throw error;
	}

	return session;
}

async function getActiveKioskSession(sessionId) {
	if (useLocalSessionStore()) {
		if (!isUnexpired(activeLocalSession)) {
			activeLocalSession = null;
			return null;
		}
		return activeLocalSession.sessionId === sessionId ? activeLocalSession : null;
	}

	const { data, error } = await getSupabaseClient()
		.from('kiosk_admin_sessions')
		.select('session_id,username,state,created_at,expires_at')
		.eq('session_id', sessionId)
		.eq('state', 'active')
		.gt('expires_at', new Date().toISOString())
		.maybeSingle();
	if (error) throw error;
	if (!data) return null;

	return {
		sessionId: data.session_id,
		username: data.username,
		state: data.state,
		createdAt: data.created_at,
		expiresAt: data.expires_at,
	};
}

async function releaseKioskSession(sessionId) {
	if (useLocalSessionStore()) {
		if (activeLocalSession?.sessionId === sessionId) activeLocalSession = null;
		return;
	}

	const { error } = await getSupabaseClient()
		.from('kiosk_admin_sessions')
		.update({ state: 'revoked' })
		.eq('session_id', sessionId)
		.eq('state', 'active');
	if (error) throw error;
}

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

module.exports = {
	createLockedSession,
	getActiveKioskSession,
	releaseKioskSession,
	upsertActiveAudioSession,
};
