const SESSION_DURATION_SECONDS = 8 * 60 * 60;

function getJwtSecret() {
	if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
	if (process.env.NODE_ENV === 'production') {
		const error = new Error('JWT_SECRET is required in production.');
		error.code = 'JWT_CONFIG_MISSING';
		throw error;
	}

	return 'bakas-local-development-jwt-secret-change-before-deployment';
}

module.exports = { getJwtSecret, SESSION_DURATION_SECONDS };
