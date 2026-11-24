# Admin authentication

The kiosk gateway uses `POST /api/auth/login` to issue an eight-hour bearer
token and a server-generated UUID session ID. The same token is needed for
`GET /api/auth/session`, `POST /api/auth/logout`, and the protected kiosk/audio
routes. A second login is rejected with HTTP 409 while the active kiosk lock is
held; sending `"forceTakeover": true` revokes the existing session.

In non-production mode, authentication and session storage default to local
memory for offline demos. The default local credentials are `admin` /
`bakas-demo`. Override them with `ADMIN_USERNAME` and `ADMIN_PASSWORD`.
`ADMIN_LOCAL_FALLBACK=false` disables those local credentials. Set
`KIOSK_SESSION_LOCAL_MODE=true` or `false` to override the session-store choice.
`JWT_SECRET` should be set even in development; production startup requests
will fail closed if it is missing.

For production, apply
[`../supabase/migrations/20261125000000_admin_sessions.sql`](../supabase/migrations/20261125000000_admin_sessions.sql),
configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `JWT_SECRET`, and add
admin rows to `public.admins`. `password_hash` uses the format
`scrypt$<salt>$<128-character-hex-hash>`, where the hash is the 64-byte output
of Node.js `crypto.scryptSync(password, salt, 64)`. Do not store plaintext
passwords in Supabase.

Authentication middleware is route-scoped, not global. The repository currently
has no mounted gallery GET handler; keep a gallery route outside the protected
kiosk route mounts when that endpoint is implemented.
