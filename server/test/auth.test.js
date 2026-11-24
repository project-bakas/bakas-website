const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');

process.env.ADMIN_USERNAME = 'test-admin';
process.env.ADMIN_PASSWORD = 'test-password';
process.env.KIOSK_SESSION_LOCAL_MODE = 'true';
process.env.JWT_SECRET = 'test-jwt-secret-for-auth-tests';

const express = require('express');
const jwt = require('jsonwebtoken');
const routes = require('../routes');
const { getJwtSecret } = require('../config/jwt');

const app = express();
app.use(express.json());
app.use(routes);

let server;
let baseUrl;

before(async () => {
	server = app.listen(0);
	await new Promise((resolve) => server.once('listening', resolve));
	baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
	if (server) await new Promise((resolve, reject) => {
		server.close((error) => error ? reject(error) : resolve());
	});
});

async function postLogin(forceTakeover = false) {
	return fetch(`${baseUrl}/api/auth/login`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			username: 'test-admin',
			password: 'test-password',
			forceTakeover,
		}),
	});
}

test('issues a UUID, enforces one active kiosk session, and allows explicit takeover', async () => {
	const invalidCredentialsResponse = await fetch(`${baseUrl}/api/auth/login`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ username: 'test-admin', password: 'wrong-password' }),
	});
	assert.equal(invalidCredentialsResponse.status, 401);

	const loginResponse = await postLogin();
	assert.equal(loginResponse.status, 200);
	const login = await loginResponse.json();
	assert.match(
		login.sessionId,
		/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
	);
	assert.ok(login.token);

	const duplicateResponse = await postLogin();
	assert.equal(duplicateResponse.status, 409);

	const missingTokenResponse = await fetch(`${baseUrl}/api/kiosk/process`, { method: 'POST' });
	assert.equal(missingTokenResponse.status, 401);

	const expiredToken = jwt.sign(
		{ username: 'test-admin', sessionId: login.sessionId },
		getJwtSecret(),
		{ expiresIn: -1 },
	);
	const expiredTokenResponse = await fetch(`${baseUrl}/api/auth/session`, {
		headers: { Authorization: `Bearer ${expiredToken}` },
	});
	assert.equal(expiredTokenResponse.status, 401);

	const sessionResponse = await fetch(`${baseUrl}/api/auth/session`, {
		headers: { Authorization: `Bearer ${login.token}` },
	});
	assert.equal(sessionResponse.status, 200);
	assert.equal((await sessionResponse.json()).sessionId, login.sessionId);

	const authenticatedProcessResponse = await fetch(`${baseUrl}/api/kiosk/process`, {
		method: 'POST',
		headers: { Authorization: `Bearer ${login.token}` },
	});
	assert.equal(authenticatedProcessResponse.status, 400);

	const publicGalleryResponse = await fetch(`${baseUrl}/api/gallery`);
	assert.notEqual(publicGalleryResponse.status, 401);

	const logoutResponse = await fetch(`${baseUrl}/api/auth/logout`, {
		method: 'POST',
		headers: { Authorization: `Bearer ${login.token}` },
	});
	assert.equal(logoutResponse.status, 200);
	assert.equal((await postLogin()).status, 200);

	const takeoverResponse = await postLogin(true);
	assert.equal(takeoverResponse.status, 200);
	const takeover = await takeoverResponse.json();
	const revokedSessionResponse = await fetch(`${baseUrl}/api/auth/session`, {
		headers: { Authorization: `Bearer ${login.token}` },
	});
	assert.equal(revokedSessionResponse.status, 401);
	assert.equal(
		(await fetch(`${baseUrl}/api/auth/session`, {
			headers: { Authorization: `Bearer ${takeover.token}` },
		})).status,
		200,
	);
});
