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
    return audioCtx;
  } catch {
    return null;
  }
}

function withAudioContext(fn: (ctx: AudioContext) => void): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          try {
            fn(ctx);
          } catch {
            // Ignore audio errors in restricted environments
          }
        })
        .catch(() => {});
      return;
    }
    fn(ctx);
  } catch {
    // Ignore audio errors in restricted environments
  }
}

export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

function scheduleTone(
  ctx: AudioContext,
  frequency: number,
  durationSec: number,
  startOffsetSec = 0,
  volume = 0.12,
  type: OscillatorType = 'sine',
  attackSec = 0.012
): void {
  const now = ctx.currentTime + startOffsetSec;
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);

  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.exponentialRampToValueAtTime(volume, now + attackSec);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.start(now);
  oscillator.stop(now + durationSec + 0.03);
}

/**
 * Synthesizes a soft, crystalline wellness bell chime ("мягкий дзинь")
 * by blending a warm sine fundamental with gentle decaying harmonic overtones.
 */
function scheduleBellChime(
  ctx: AudioContext,
  frequency: number,
  durationSec: number,
  startOffsetSec = 0,
  volume = 0.13
): void {
  // Warm fundamental
  scheduleTone(ctx, frequency, durationSec, startOffsetSec, volume, 'sine', 0.008);
  // Subtle octave bell shimmer
  scheduleTone(
    ctx,
    frequency * 2,
    durationSec * 0.58,
    startOffsetSec,
    volume * 0.24,
    'sine',
    0.006
  );
  // Delicate crystalline upper harmonic
  scheduleTone(
    ctx,
    frequency * 3,
    durationSec * 0.32,
    startOffsetSec,
    volume * 0.07,
    'sine',
    0.005
  );
}

/** Short pleasant countdown tick for the last 3 seconds (3, 2, 1) */
export function playCountdownBeep(): void {
  withAudioContext((ctx) => {
    scheduleTone(ctx, 587.33, 0.11, 0, 0.09, 'sine', 0.01); // D5
  });
}

/** Ascending two-note chime when a work phase begins (energizing "go" cue) */
export function playWorkStartCue(): void {
  withAudioContext((ctx) => {
    scheduleBellChime(ctx, 659.25, 0.3, 0, 0.1); // E5
    scheduleBellChime(ctx, 880, 0.5, 0.1, 0.12); // A5
  });
}

/** Soft descending two-note chime when a rest phase begins (calming "breathe" cue) */
export function playRestStartCue(): void {
  withAudioContext((ctx) => {
    scheduleBellChime(ctx, 783.99, 0.3, 0, 0.1); // G5
    scheduleBellChime(ctx, 523.25, 0.55, 0.1, 0.12); // C5
  });
}

let lastCompleteChimeAt = 0;

/** Warm celebratory bell arpeggio when the entire workout completes (deduplicated) */
export function playWorkoutCompleteChime(): void {
  const nowMs = Date.now();
  if (nowMs - lastCompleteChimeAt < 1500) return;
  lastCompleteChimeAt = nowMs;

  withAudioContext((ctx) => {
    scheduleBellChime(ctx, 523.25, 0.45, 0, 0.11); // C5
    scheduleBellChime(ctx, 659.25, 0.48, 0.11, 0.11); // E5
    scheduleBellChime(ctx, 783.99, 0.56, 0.22, 0.12); // G5
    scheduleBellChime(ctx, 1046.5, 0.92, 0.34, 0.13); // C6
  });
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
