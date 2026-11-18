import { useCallback, useEffect, useRef, useState } from 'react';

function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const completionRef = useRef(null);
  const transcriptRef = useRef('');
  const errorRef = useRef('');

  const startListening = useCallback(() => {
    const Recognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!Recognition) {
      throw new Error('Speech recognition is not supported by this browser.');
    }

    const recognition = new Recognition();
    recognition.lang = 'fil-PH';
    recognition.continuous = true;
    recognition.interimResults = true;
    transcriptRef.current = '';
    errorRef.current = '';

    let resolveCompletion;
    const completion = new Promise((resolve) => {
      resolveCompletion = resolve;
    });
    completionRef.current = { promise: completion, resolve: resolveCompletion };

    recognition.onresult = (event) => {
      const results = Array.from(event.results, (result) => result[0].transcript);
      transcriptRef.current = results.join(' ').trim();
    };

    recognition.onerror = (event) => {
      const messages = {
        'audio-capture': 'No microphone was found. Check the kiosk microphone.',
        network: 'Speech recognition could not connect. Check the network.',
        'not-allowed': 'Allow microphone access to record your voice.',
        'service-not-allowed': 'Speech recognition is not available in this browser.',
        'no-speech': 'No speech was detected. Please try again.',
      };
      errorRef.current =
        messages[event.error] || 'Speech recognition failed. Please try again.';
    };

    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
      setIsListening(false);
      completionRef.current?.resolve({
        transcript: transcriptRef.current,
        error: errorRef.current,
      });
      completionRef.current = null;
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setIsListening(true);
    } catch (error) {
      recognitionRef.current = null;
      completionRef.current = null;
      throw new Error(error.message || 'Unable to start speech recognition.');
    }
  }, []);

  const stopListening = useCallback(() => {
    const recognition = recognitionRef.current;
    const completion = completionRef.current;

    if (!recognition || !completion) {
      return Promise.resolve({
        transcript: transcriptRef.current,
        error: errorRef.current,
      });
    }

    recognition.stop();
    return completion.promise;
  }, []);

  useEffect(() => {
    return () => {
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      recognition?.abort();
    };
  }, []);

  return { isListening, startListening, stopListening };
}

export default useSpeechRecognition;
