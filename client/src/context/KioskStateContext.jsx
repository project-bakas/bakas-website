import React, { createContext, useContext, useState, useCallback } from 'react';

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
  const [tokens, setTokens] = useState([]); // Array of Baybayin glyphs or objects
  const [errorMessage, setErrorMessage] = useState(null);

  const setState = useCallback((newState) => {
    setKioskState(newState);
  }, []);

  const resetToIdle = useCallback(() => {
    setTranscript('');
    setSyllables([]);
    setTokens([]);
    setErrorMessage(null);
    setKioskState(KIOSK_STATES.IDLE);
  }, []);

  const sendToPlotter = useCallback(async () => {
    try {
      console.log('Sending payload to gantry plotter:', { transcript, syllables, tokens });
      alert(`Sent "${transcript}" to physical gantry plotter!`);
      resetToIdle();
    } catch (err) {
      setErrorMessage('Failed to send payload to gantry plotter.');
    }
  }, [transcript, syllables, tokens, resetToIdle]);

  return (
    <KioskStateContext.Provider
      value={{
        kioskState,
        state: kioskState, // Alias for component compatibility
        setState,
        transcript,
        setTranscript,
        syllables,
        setSyllables,
        tokens,
        baybayinTokens: tokens, // Alias for component compatibility
        setTokens,
        errorMessage,
        resetToIdle,
        sendToPlotter,
        approveTransliteration: sendToPlotter,
      }}
    >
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