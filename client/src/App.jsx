
import { useEffect, useState } from 'react';
import KioskShell from './components/kiosk/KioskShell.jsx';
import {
  getAuthSession,
  loginAdmin,
  logoutAdmin,
  processBakasKioskAudio,
} from './services/api.js';

function App() {
  const [token, setToken] = useState('');
  const [session, setSession] = useState(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [requiresTakeover, setRequiresTakeover] = useState(false);
  const [isLoading, setIsLoading] = useState(
    () => Boolean(window.localStorage.getItem('bakasAdminToken')),
  );

  useEffect(() => {
    let active = true;
    const storedToken = window.localStorage.getItem('bakasAdminToken');
    if (!storedToken) {
      return () => { active = false; };
    }

    getAuthSession(storedToken)
      .then((activeSession) => {
        if (!active) return;
        setToken(storedToken);
        setSession(activeSession);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401) {
          window.localStorage.removeItem('bakasAdminToken');
        } else {
          setAuthError(error.message);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => { active = false; };
  }, []);

  async function handleLogin(event, forceTakeover = false) {
    event.preventDefault();
    setAuthError('');
    setRequiresTakeover(false);
    try {
      const result = await loginAdmin(username, password, forceTakeover);
      window.localStorage.setItem('bakasAdminToken', result.token);
      setToken(result.token);
      setSession({
        sessionId: result.sessionId,
        state: result.session.state,
      });
      setPassword('');
    } catch (error) {
      setAuthError(error.message);
      setRequiresTakeover(error.status === 409);
    }
  }

  async function handleLogout() {
    try {
      await logoutAdmin(token);
    } catch (error) {
      if (error.status !== 401) {
        setAuthError(error.message);
        return;
      }
    }

    window.localStorage.removeItem('bakasAdminToken');
    setToken('');
    setSession(null);
    setAuthError('');
  }

  const handleBackendIntegration = async (audioBlob) => {
    const kioskData = await processBakasKioskAudio(
      audioBlob,
      session.sessionId,
      '',
      token,
    );

    console.log("RAW BACKEND PAYLOAD:", kioskData);

    return {
      transcript: kioskData.text || '',
      syllables: (kioskData.syllables || []).map(s => s.text),
      tokens: (kioskData.baybayin || []).map(b => ({
        syllable: b.syllable,
        glyph: b.baseGlyph,
      }))
    };
  };

  if (isLoading) return <main className="kiosk-shell"><p role="status">Restoring kiosk session...</p></main>;

  if (!token || !session) {
    return (
      <main className="kiosk-shell">
        <form onSubmit={handleLogin} style={{ maxWidth: 360, margin: '15vh auto', padding: 24 }}>
          <p className="kiosk-eyebrow">BAKAS ADMIN GATEWAY</p>
          <h1 className="kiosk-title">Sign in to the kiosk</h1>
          <label style={{ display: 'block', marginBottom: 12 }}>
            Username
            <input
              autoComplete="username"
              onChange={(event) => setUsername(event.target.value)}
              required
              value={username}
              style={{ display: 'block', width: '100%', padding: 10, marginTop: 4 }}
            />
          </label>
          <label style={{ display: 'block', marginBottom: 12 }}>
            Password
            <input
              autoComplete="current-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
              style={{ display: 'block', width: '100%', padding: 10, marginTop: 4 }}
            />
          </label>
          {authError && <p className="kiosk-error" role="alert">{authError}</p>}
          <button type="submit" className="kiosk-action-btn secondary">
            Sign in
          </button>
          {requiresTakeover && (
            <button
              type="button"
              className="kiosk-action-btn secondary"
              onClick={(event) => handleLogin(event, true)}
              style={{ marginLeft: 8 }}
            >
              Force takeover
            </button>
          )}
        </form>
      </main>
    );
  }

  return (
    <>
      {authError && <p className="kiosk-error" role="alert">{authError}</p>}
      <KioskShell
        onLogout={handleLogout}
        onRecordingComplete={handleBackendIntegration}
      />
    </>
  );
}

export default App;