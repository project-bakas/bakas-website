const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../config/jwt');
const { getActiveKioskSession } = require('../models/KioskSession');

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function authMiddleware(req, res, next) {
	const authorization = req.get('authorization') || '';
	const match = authorization.match(/^Bearer\s+(.+)$/i);
	if (!match) {
		return res.status(401).json({ status: 'error', message: 'A valid bearer token is required.' });
	}

	let claims;
	try {
		claims = jwt.verify(match[1], getJwtSecret());
	} catch (error) {
		if (error.code === 'JWT_CONFIG_MISSING') {
			return res.status(503).json({ status: 'error', message: 'Authentication is not configured.' });
		}
		return res.status(401).json({ status: 'error', message: 'The bearer token is invalid or expired.' });
	}

	if (
		typeof claims !== 'object'
		|| typeof claims.username !== 'string'
		|| typeof claims.sessionId !== 'string'
		|| !UUID_PATTERN.test(claims.sessionId)
	) {
		return res.status(401).json({ status: 'error', message: 'The bearer token is invalid or expired.' });
	}

	try {
		const session = await getActiveKioskSession(claims.sessionId);
		if (!session || session.username !== claims.username) {
			return res.status(401).json({ status: 'error', message: 'The kiosk session is no longer active.' });
		}
		req.admin = { username: claims.username, sessionId: claims.sessionId };
		return next();
	} catch (error) {
		console.error('Kiosk session validation failed:', error);
		return res.status(503).json({ status: 'error', message: 'Kiosk session validation is unavailable.' });
	}
}

module.exports = authMiddleware;
