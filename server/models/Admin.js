const crypto = require('node:crypto');
const { getSupabaseClient } = require('../config/db');

function secureStringEqual(left, right) {
	const leftHash = crypto.createHash('sha256').update(left).digest();
	const rightHash = crypto.createHash('sha256').update(right).digest();
	return crypto.timingSafeEqual(leftHash, rightHash);
}

function verifyPasswordHash(password, encodedHash) {
	if (typeof encodedHash !== 'string') return false;
	const [algorithm, salt, hash] = encodedHash.split('$');
	if (algorithm !== 'scrypt' || !salt || !hash || !/^[0-9a-f]{128}$/i.test(hash)) {
		return false;
	}

	const actual = crypto.scryptSync(password, salt, 64);
	return crypto.timingSafeEqual(actual, Buffer.from(hash, 'hex'));
}

function getLocalCredentials() {
	const allowLocalFallback = process.env.ADMIN_LOCAL_FALLBACK !== 'false'
		&& process.env.NODE_ENV !== 'production';
	if (!allowLocalFallback) return null;

	return {
		username: process.env.ADMIN_USERNAME || 'admin',
		password: process.env.ADMIN_PASSWORD || 'bakas-demo',
	};
}

async function authenticateAdmin(username, password) {
	if (typeof username !== 'string' || typeof password !== 'string') return null;

	const localCredentials = getLocalCredentials();
	if (
		localCredentials
		&& secureStringEqual(username, localCredentials.username)
		&& secureStringEqual(password, localCredentials.password)
	) {
		return { username: localCredentials.username };
	}

	if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
		if (localCredentials) return null;
		const error = new Error('Supabase environment variables are not configured.');
		error.code = 'SUPABASE_CONFIG_MISSING';
		throw error;
	}

	const { data, error } = await getSupabaseClient()
		.from('admins')
		.select('username,password_hash,is_active')
		.eq('username', username)
		.maybeSingle();

	if (error) throw error;
	if (!data || data.is_active === false || !verifyPasswordHash(password, data.password_hash)) {
		return null;
	}

	return { username: data.username };
}

module.exports = { authenticateAdmin, verifyPasswordHash };