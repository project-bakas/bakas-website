import { useRef } from 'react';

function PushToTalkButton({ isRecording, onStart, onStop }) {
  const isPressed = useRef(false);

  function handlePressStart(event) {
    if (isPressed.current || (event.type === 'pointerdown' && event.button !== 0)) {
      return;
    }

    event.preventDefault();
    isPressed.current = true;
    if (event.pointerId !== undefined) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    onStart();
  }

  function handlePressEnd(event) {
    if (!isPressed.current) return;
    event?.preventDefault?.();
    isPressed.current = false;
    onStop();
  }

  function handleKeyDown(event) {
    if (event.key === ' ' || event.key === 'Enter') handlePressStart(event);
  }

  function handleKeyUp(event) {
    if (event.key === ' ' || event.key === 'Enter') handlePressEnd(event);
  }

  return (
    <button
      type="button"
      className={`push-to-talk-button ${isRecording ? 'recording' : ''}`}
      aria-pressed={isRecording}
      onPointerDown={handlePressStart}
      onPointerUp={handlePressEnd}
      onPointerCancel={handlePressEnd}
      onLostPointerCapture={handlePressEnd}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={handlePressEnd}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span className="button-symbol" aria-hidden="true">
        {isRecording ? '■' : '●'}
      </span>
      {isRecording ? 'RELEASE TO FINISH' : 'HOLD TO SPEAK'}
    </button>
  );
}

export default PushToTalkButton;
