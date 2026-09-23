/**
 * Web Audio API synthesizer for authentic Election Commission EVM Beep Sound
 * Fast, instant zero-latency tone generation with shared AudioContext
 */

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
        if (!sharedAudioCtx) {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            if (AudioContextClass) {
                sharedAudioCtx = new AudioContextClass();
            }
        }
        if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
            sharedAudioCtx.resume().catch(() => {});
        }
        return sharedAudioCtx;
    } catch (e) {
        console.warn('AudioContext initialization error:', e);
        return null;
    }
}

/** Pre-warm audio context on user interaction */
export function warmUpAudio(): void {
    getAudioContext();
}

/**
 * Play authentic Election Commission EVM continuous buzzer beep
 * Starts at 0.00ms instantly on button press
 */
export function playEvmBeep(durationSeconds: number = 1.8): void {
    const audioCtx = getAudioContext();
    if (!audioCtx) return;

    try {
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        const now = audioCtx.currentTime;
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        // Authentic ECI EVM buzzer timbre & pitch (2000 Hz electronic buzzer)
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(2000, now);

        // Immediate instant start without delay
        gainNode.gain.setValueAtTime(0.35, now);
        gainNode.gain.setValueAtTime(0.35, now + (durationSeconds - 0.1));
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + durationSeconds);

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        oscillator.start(now);
        oscillator.stop(now + durationSeconds + 0.05);
    } catch (e) {
        console.warn('Error playing EVM beep:', e);
    }
}

export function playVvpatDropSound(): void {
    const audioCtx = getAudioContext();
    if (!audioCtx) return;

    try {
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        const now = audioCtx.currentTime;
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(320, now);
        oscillator.frequency.exponentialRampToValueAtTime(80, now + 0.35);

        gainNode.gain.setValueAtTime(0.2, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        oscillator.start(now);
        oscillator.stop(now + 0.4);
    } catch (e) {}
}
