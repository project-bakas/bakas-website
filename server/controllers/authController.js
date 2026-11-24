const jwt = require('jsonwebtoken');
const { authenticateAdmin } = require('../models/Admin');
const {
	createLockedSession,
	getActiveKioskSession,
	releaseKioskSession,
} = require('../models/KioskSession');
const { getJwtSecret, SESSION_DURATION_SECONDS } = require('../config/jwt');

function sendAuthError(res, error) {
	if (error.code === 'KIOSK_SESSION_LOCKED') {
		return res.status(409).json({ status: 'error', message: error.message });
	}
	if (error.code === 'JWT_CONFIG_MISSING' || error.code === 'SUPABASE_CONFIG_MISSING') {
		return res.status(503).json({ status: 'error', message: 'Authentication is not configured.' });
	}

	console.error('Authentication request failed:', error);
	return res.status(500).json({ status: 'error', message: 'Authentication request failed.' });
}

async function login(req, res) {
	try {
		const { username, password, forceTakeover = false } = req.body || {};
		if (typeof forceTakeover !== 'boolean') {
			return res.status(400).json({ status: 'error', message: 'forceTakeover must be a boolean.' });
		}

		const admin = await authenticateAdmin(username, password);
		if (!admin) {
			return res.status(401).json({ status: 'error', message: 'Invalid administrator credentials.' });
		}

		const expiresAt = new Date(Date.now() + SESSION_DURATION_SECONDS * 1000).toISOString();
		const session = await createLockedSession({
			username: admin.username,
			expiresAt,
			forceTakeover,
		});

		try {
			const token = jwt.sign(
				{ username: admin.username, sessionId: session.sessionId },
				getJwtSecret(),
				{ expiresIn: SESSION_DURATION_SECONDS },
			);
			return res.status(200).json({
				status: 'success',
				token,
				sessionId: session.sessionId,
				expiresAt,
				session: { state: session.state, username: admin.username },
			});
		} catch (error) {
			await releaseKioskSession(session.sessionId);
			throw error;
		}
	} catch (error) {
		return sendAuthError(res, error);
	}
}

async function logout(req, res) {
	try {
		await releaseKioskSession(req.admin.sessionId);
		return res.status(200).json({ status: 'success', state: 'logged_out' });
	} catch (error) {
		return sendAuthError(res, error);
	}
}

async function getSession(req, res) {
	try {
		const session = await getActiveKioskSession(req.admin.sessionId);
		if (!session) {
			return res.status(401).json({ status: 'error', message: 'The kiosk session is no longer active.' });
		}

		return res.status(200).json({
			status: 'success',
			sessionId: session.sessionId,
			state: session.state,
			username: session.username,
			expiresAt: session.expiresAt,
		});
	} catch (error) {
		return sendAuthError(res, error);
	}
}

module.exports = { login, logout, getSession };