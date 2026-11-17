function PushToTalkButton({ isRecording, onStart, onStop }) {

  // Check whether to start or stop recording
  function handleClick() {
    if (isRecording) {
      onStop();
    } else {
      onStart();
    }
  }

  return (
    <button
      className={`push-to-talk-button ${isRecording ? 'recording' : ''}`}
      onClick={handleClick}
    >
      <span className="button-symbol">
        {isRecording ? '■' : '●'}
      </span>

      {isRecording ? 'STOP RECORDING' : 'START RECORDING'}
    </button>
  );
}

export default PushToTalkButton;



