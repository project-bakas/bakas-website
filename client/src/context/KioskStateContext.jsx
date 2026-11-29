import { createContext, useCallback, useContext, useMemo, useState } from 'react';

export const KIOSK_STATES = {
  IDLE: 'IDLE',
  RECORDING: 'RECORDING',
  TRANSLITERATING: 'TRANSLITERATING',
  PREVIEW: 'PREVIEW',
};

const KioskStateContext = createContext(null);

export function KioskStateProvider({ children }) {
  const [kioskState, setKioskState] = useState(KIOSK_STATES.IDLE);
  const [transcript, setTranscript] = useState('');
  const [syllables, setSyllables] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [errorMessage, setErrorMessage] = useState('');

  const resetToIdle = useCallback(() => {
    setTranscript('');
    setSyllables([]);
    setTokens([]);
    setMetrics({});
    setErrorMessage('');
    setKioskState(KIOSK_STATES.IDLE);
  }, []);

  const sendToPlotter = useCallback(() => {
    setErrorMessage('Plotter connection is not configured yet.');
  }, []);

  const value = useMemo(
    () => ({
      kioskState,
      state: kioskState,
      setState: setKioskState,
      transcript,
      setTranscript,
      syllables,
      setSyllables,
      tokens,
      baybayinTokens: tokens,
      setTokens,
      metrics,
      setMetrics,
      errorMessage,
      setErrorMessage,
      resetToIdle,
      sendToPlotter,
      approveTransliteration: sendToPlotter,
    }),
    [
      kioskState,
      transcript,
      syllables,
      tokens,
      metrics,
      errorMessage,
      resetToIdle,
      sendToPlotter,
    ]
  );

  return (
    <KioskStateContext.Provider value={value}>
      {children}
    </KioskStateContext.Provider>
  );
}

export function useKioskState() {
  const context = useContext(KioskStateContext);
  if (!context) {
    throw new Error('useKioskState must be used within a KioskStateProvider');
  }
  return context;
}