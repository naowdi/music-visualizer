const audio = document.getElementById('audio');
const canvas = document.getElementById('canvas');
const context = canvas.getContext('2d');
const fileInput = document.getElementById('audio-file');
const fileName = document.getElementById('file-name');
const playButton = document.getElementById('play-btn');
const status = document.getElementById('status');

let audioContext;
let analyser;
let frequencyData;
let animationFrame;
let audioUrl;

fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;

    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = URL.createObjectURL(file);
    audio.src = audioUrl;
    audio.load();

    fileName.textContent = file.name;
    status.textContent = 'Ready to play.';
    playButton.disabled = false;
    playButton.textContent = 'Play';
});

playButton.addEventListener('click', async () => {
    if (audio.paused) {
        try {
            await startPlayback();
        } catch (error) {
            console.error('Unable to play the selected audio:', error);
            status.textContent = error instanceof Error
                ? `Could not start playback: ${error.message}`
                : 'Could not start playback. Try another audio file or browser.';
        }
    } else {
        audio.pause();
    }
});

audio.addEventListener('play', () => {
    playButton.textContent = 'Pause';
    status.textContent = 'Playing.';
    startVisualization();
});

audio.addEventListener('pause', () => {
    playButton.textContent = 'Play';
    if (!audio.ended) status.textContent = 'Paused.';
    stopVisualization();
});

audio.addEventListener('ended', () => {
    playButton.textContent = 'Play again';
    status.textContent = 'Playback finished.';
});

audio.addEventListener('error', () => {
    status.textContent = 'This audio file could not be opened. Try another file.';
});

window.addEventListener('beforeunload', () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
});

async function startPlayback() {
    if (!audioContext) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
            throw new Error('This browser does not support the Web Audio API.');
        }

        audioContext = new AudioContextClass();
        analyser = audioContext.createAnalyser();
        const source = audioContext.createMediaElementSource(audio);
        source.connect(analyser);
        analyser.connect(audioContext.destination);
        analyser.fftSize = 256;
        frequencyData = new Uint8Array(analyser.frequencyBinCount);
    }

    await audioContext.resume();
    await audio.play();
}

function startVisualization() {
    if (animationFrame !== undefined || !analyser) return;

    const draw = () => {
        animationFrame = undefined;
        if (audio.paused || audio.ended) return;

        analyser.getByteFrequencyData(frequencyData);
        context.fillStyle = '#090d16';
        context.fillRect(0, 0, canvas.width, canvas.height);

        const barWidth = canvas.width / frequencyData.length;
        frequencyData.forEach((value, index) => {
            const barHeight = (value / 255) * canvas.height;
            context.fillStyle = `rgb(${Math.min(value + 50, 255)}, 100, 255)`;
            context.fillRect(
                index * barWidth,
                canvas.height - barHeight,
                Math.max(1, barWidth - 2),
                barHeight
            );
        });

        animationFrame = requestAnimationFrame(draw);
    };

    animationFrame = requestAnimationFrame(draw);
}

function stopVisualization() {
    if (animationFrame !== undefined) {
        cancelAnimationFrame(animationFrame);
        animationFrame = undefined;
    }
}
