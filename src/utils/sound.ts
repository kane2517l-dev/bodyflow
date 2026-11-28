let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return null;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function unlockAudio(): void {
  getAudioContext();
}

function playTone(
  frequency: number,
  durationSec: number,
  startOffsetSec = 0,
  volume = 0.12,
  type: OscillatorType = 'sine'
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + startOffsetSec;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);

    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(now);
    oscillator.stop(now + durationSec + 0.02);
  } catch {
    // Ignore audio errors in restricted environments
  }
}

/** Short pleasant countdown beep for the last 3 seconds (3, 2, 1) */
export function playCountdownBeep(): void {
  playTone(587.33, 0.11, 0, 0.11, 'sine'); // D5
}

/** Gentle two-note ascending chime on phase change (work <-> rest) */
export function playPhaseChangeBeep(): void {
  playTone(523.25, 0.14, 0, 0.12, 'triangle'); // C5
  playTone(783.99, 0.24, 0.1, 0.13, 'sine'); // G5
}

let lastCompleteChimeAt = 0;

/** Warm celebratory chime when the entire workout completes (deduplicated) */
export function playWorkoutCompleteChime(): void {
  const nowMs = Date.now();
  if (nowMs - lastCompleteChimeAt < 1500) return;
  lastCompleteChimeAt = nowMs;

  playTone(523.25, 0.18, 0, 0.11, 'sine'); // C5
  playTone(659.25, 0.18, 0.11, 0.11, 'sine'); // E5
  playTone(783.99, 0.24, 0.22, 0.12, 'sine'); // G5
  playTone(1046.5, 0.42, 0.34, 0.13, 'sine'); // C6
}

/** Safely trigger Vibration API haptic feedback if supported by the device */
function triggerVibration(pattern: number | number[]): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore vibration errors in restricted browsers
  }
}

/** Celebratory haptic pulse when reaching the workout finish screen */
export function triggerCelebrationHaptic(): void {
  triggerVibration([40, 60, 90]);
}

/** Subtle tap haptic feedback for interactive check-in confirmation */
export function triggerLightHaptic(): void {
  triggerVibration(15);
}
