import { useState, useRef, useEffect } from 'react';

function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioURL, setAudioURL] = useState(null);
  const [error, setError] = useState('');
  const [stream, setStream] = useState(null); //ADDED: Store the microphone stream in state to pass it to the visualizer

  const recorder = useRef(null);
  const audioStream = useRef(null);
  const audioChunks = useRef([]);

  // Start recording
  async function startRecording() {
    try {
      setError('');

      // Check microphone availability
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone access is not available.');
      }

      // Ask permission to use the microphone
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      audioStream.current = stream;
      setStream(stream); //ADDED: send the stream to the visualizer
      audioChunks.current = [];

      // Create the recorder
      const mediaRecorder = new MediaRecorder(stream);
      recorder.current = mediaRecorder;

      // Save the recorded audio
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.current.push(event.data);
        }
      };

      // Save audio when recording stops
      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunks.current, {
          type: mediaRecorder.mimeType,
        });

        const url = URL.createObjectURL(audioBlob);

        setAudioURL(url);
        setIsRecording(false);

        // Turn off the microphone
        stream.getTracks().forEach((track) => track.stop());
        audioStream.current = null;
        setStream(null); //ADDED: Tell the visualizer that the stream is gone
      };

      mediaRecorder.start();
      setIsRecording(true);

    } catch (err) {
      setError(err.message || 'Unable to access the microphone.');
      setIsRecording(false);
      setStream(null); //ADDED: Clear the stream if an error occurs

      // Stop microphone if an error occurs
      if (audioStream.current) {
        audioStream.current.getTracks().forEach((track) => track.stop());
        audioStream.current = null;
      }
    }
  }

  // Stop recording
  function stopRecording() {
    if (recorder.current && recorder.current.state === 'recording') {
      recorder.current.stop();
    }
  }

  // Clear the recorded audio
  function clearRecording() {
    if (audioURL) {
      URL.revokeObjectURL(audioURL);
    }

    setAudioURL(null);
    setError('');
    audioChunks.current = [];
  }

  // Clean up when leaving the dashboard
  useEffect(() => {
    return () => {
      if (recorder.current?.state === 'recording') {
        recorder.current.stop();
      }

      if (audioStream.current) {
        audioStream.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return {
    isRecording,
    audioURL,
    error,
    stream, //ADDED: App.jsx passes this to AudioVisualizerCanvas.jsx so it can visualize the sound while recording
    startRecording,
    stopRecording,
    clearRecording,
  };
}

export default useAudioRecorder;



