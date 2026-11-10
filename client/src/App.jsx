import { useEffect, useState } from 'react';
import { fetchTransliteration } from './services/api';
import { socket, WS_EVENTS } from './services/websocketClient';

export default function App() {
  const [apiResult, setApiResult] = useState(null);
  const [socketStatus, setSocketStatus] = useState('Disconnected');
  const [pongData, setPongData] = useState(null);

  useEffect(() => {
    // 1. Test REST API Contract
    fetchTransliteration('Mabuhay')
      .then((data) => setApiResult(data))
      .catch((err) => setApiResult({ error: err.message }));

    // 2. Test Socket.io Real-Time Connection
    socket.connect();

    socket.on('connect', () => {
      setSocketStatus(`Connected (Socket ID: ${socket.id})`);

      // Emit heartbeat ping to server
      socket.emit(WS_EVENTS.HEARTBEAT_PING, {
        event: 'PING',
        deviceId: 'REACT_CLIENT_TEST',
      });
    });

    socket.on(WS_EVENTS.HEARTBEAT_PONG, (data) => {
      setPongData(data);
    });

    socket.on('disconnect', () => {
      setSocketStatus('Disconnected');
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui, sans-serif', maxWidth: '600px' }}>
      <h2>B.A.K.A.S. Frontend Integration Check</h2>

      <div style={{ background: '#f4f4f5', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
        <h3>1. REST API (/api/transcribe)</h3>
        <pre>{JSON.stringify(apiResult, null, 2)}</pre>
      </div>

      <div style={{ background: '#f4f4f5', padding: '1rem', borderRadius: '8px' }}>
        <h3>2. WebSocket (/plotter)</h3>
        <p><strong>Status:</strong> {socketStatus}</p>
        <p><strong>Heartbeat Pong Payload:</strong></p>
        <pre>{JSON.stringify(pongData, null, 2)}</pre>
      </div>
    </div>
  );
}