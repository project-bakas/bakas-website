const { createClient } = require('@supabase/supabase-js');

let supabase;

function getSupabaseClient() {
	if (supabase) return supabase;

	const url = process.env.SUPABASE_URL;
	const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
	if (!url || !serviceRoleKey) {
		const error = new Error('Supabase environment variables are not configured.');
		error.code = 'SUPABASE_CONFIG_MISSING';
		throw error;
	}

	supabase = createClient(url, serviceRoleKey);
	return supabase;
}

module.exports = { getSupabaseClient };
