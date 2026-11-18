import KioskShell from './components/kiosk/KioskShell.jsx';

function App({ onRecordingComplete }) {
  return <KioskShell onRecordingComplete={onRecordingComplete} />;
}

export default App;
