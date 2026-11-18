import { useRef, useEffect, useState } from 'react';

function AudioVisualizerCanvas({ stream, isRecording }) {
    const canvasRef = useRef(null);
    const [isSilent, setIsSilent] = useState(false);

    useEffect(() => {
        if (!isRecording || !stream) {
            return;
        }

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        const source = audioContext.createMediaStreamSource(stream);
        source.connect(analyser);

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const barCount = 32;
        const step = Math.floor(bufferLength / barCount);
        const barWidth = canvas.width / barCount;

        let animationId;
        let silentFrames = 0;
        let silentNow = false;

        function draw() {
            animationId = requestAnimationFrame(draw);
            analyser.getByteFrequencyData(dataArray);
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            let total = 0;

            for (let i = 0; i < barCount; i++) {
                const value = dataArray[i * step];
                total += value;
                const barHeight = Math.max((value / 255) * canvas.height, 3);
                const x = i * barWidth + barWidth / 4;
                const y = (canvas.height - barHeight) / 2;
                ctx.fillStyle = '#a45d43';
                ctx.fillRect(x, y, barWidth / 2, barHeight);
            }

            const average = total / barCount;

            if (average < 5) {
                silentFrames++;
            } else {
                silentFrames = 0;
            }

            const nowSilent = silentFrames > 120;
            if (nowSilent !== silentNow) {
                silentNow = nowSilent;
                setIsSilent(nowSilent);
            }
        }

        draw();

        return () => {
            cancelAnimationFrame(animationId);
            source.disconnect();
            audioContext.close();
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            setIsSilent(false);
        };
    }, [isRecording, stream]);

    return (
        <div className="visualizer-container"> {/* Wrapper for the canvas and the warning */}
            <canvas
                ref={canvasRef}
                className={`audio-visualizer ${isRecording ? 'active' : ''}`}
                width="400"
                height="100"
            ></canvas>
            {isRecording && isSilent && (
                <p className="silence-alert">No sound detected. Please check your microphone.</p>
            )}
        </div>
    );
}

export default AudioVisualizerCanvas; 