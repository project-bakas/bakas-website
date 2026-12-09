import { useEffect, useRef, useState } from 'react';

function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioURL, setAudioURL] = useState(null);
  const [error, setError] = useState('');
  const [stream, setStream] = useState(null);

  const recorder = useRef(null);
  const audioStream = useRef(null);
  const audioChunks = useRef([]);
  const audioURLRef = useRef(null);
  const audioBlobRef = useRef(null);
  const isStartingRef = useRef(false);

  function clearRecording() { 
    if (audioURLRef.current) {
      URL.revokeObjectURL(audioURLRef.current);
      audioURLRef.current = null;
    }
    audioBlobRef.current = null;
    audioChunks.current = [];
    setAudioURL(null);
    setError('');
  }

  async function startRecording() {
    clearRecording();
    isStartingRef.current = true;

    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        throw new Error('Audio recording is not supported by this browser.');
      }

      const activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });

      if (!isStartingRef.current) {
        activeStream.getTracks().forEach((track) => track.stop());
        return false;
      }

      audioStream.current = activeStream;
      audioChunks.current = [];
      setStream(activeStream);

      const mediaRecorder = new MediaRecorder(activeStream);
      recorder.current = mediaRecorder;
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunks.current.push(event.data);
      };
      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunks.current, {
          type: mediaRecorder.mimeType || 'audio/webm',
        });
        audioBlobRef.current = blob;
        if (blob.size > 0) {
          audioURLRef.current = URL.createObjectURL(blob);
          setAudioURL(audioURLRef.current);
        }
        setIsRecording(false);
        activeStream.getTracks().forEach((track) => track.stop());
        audioStream.current = null;
        setStream(null);
      };

      mediaRecorder.start();
      setIsRecording(true);
      return true;
    } catch (error) {
      isStartingRef.current = false;
      if (audioStream.current) {
        audioStream.current.getTracks().forEach((track) => track.stop());
        audioStream.current = null;
      }
      setStream(null);
      setIsRecording(false);
      setError(error.message || 'Unable to access the microphone.');
      return false;
    }
  }

  function stopRecording() {
    isStartingRef.current = false;

    const activeRecorder = recorder.current;
    if (!activeRecorder || activeRecorder.state !== 'recording') {
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      activeRecorder.addEventListener(
        'stop',
        () => resolve(audioBlobRef.current),
        { once: true }
      );
      activeRecorder.stop();
    });
  }

  useEffect(
    () => () => {
      isStartingRef.current = false;
      if (recorder.current?.state === 'recording') recorder.current.stop();
      audioStream.current?.getTracks().forEach((track) => track.stop());
      if (audioURLRef.current) URL.revokeObjectURL(audioURLRef.current);
    },
    []
  );

  return {
    isRecording,
    audioURL,
    error,
    stream,
    startRecording,
    stopRecording,
    clearRecording,
  };
}

export default useAudioRecorder;