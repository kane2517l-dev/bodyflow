import { BreathPhaseKind } from './breathwork';

let ctx: AudioContext | null = null;
let finalCtx: AudioContext | null = null;
let finalCloseTimer: number | null = null;

function closeContext(context: AudioContext | null): void {
  if (!context) return;
  try { void context.close().catch(() => {}); } catch { /* already closed */ }
}

function stopFinalBowl(): void {
  if (finalCloseTimer !== null) window.clearTimeout(finalCloseTimer);
  finalCloseTimer = null;
  closeContext(finalCtx);
  finalCtx = null;
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

export function unlockBreathAudio(): void {
  stopFinalBowl();
  const c = getCtx();
  if (c && c.state === 'suspended') {
    void c.resume().catch(() => {});
  }
}

interface ToneOptions {
  freq: number;
  durationSec: number;
  delaySec?: number;
  volume?: number;
  type?: OscillatorType;
  attackSec?: number;
}

function tone({
  freq,
  durationSec,
  delaySec = 0,
  volume = 0.12,
  type = 'sine',
  attackSec = 0.02,
}: ToneOptions): void {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime + delaySec;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + attackSec);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.05);
}

/** Warm decaying partial stack to imitate a struck singing bowl */
function bowlStrike(freq: number, delaySec: number, volume: number): void {
  tone({ freq, durationSec: 2.4, delaySec, volume, attackSec: 0.008 });
  tone({ freq: freq * 2.02, durationSec: 1.6, delaySec, volume: volume * 0.4, attackSec: 0.006 });
  tone({ freq: freq * 2.98, durationSec: 1.0, delaySec, volume: volume * 0.16, attackSec: 0.005 });
  tone({ freq: freq * 4.16, durationSec: 0.6, delaySec, volume: volume * 0.07, attackSec: 0.004 });
}

/** Soft resonant singing-bowl hit for stage start / session end */
export function playBreathBowl(final = false): void {
  unlockBreathAudio();
  if (final) {
    bowlStrike(392, 0, 0.16); // G4
    bowlStrike(523.25, 0.55, 0.15); // C5
  } else {
    bowlStrike(432, 0, 0.15);
  }
}

/** Soft percussive impulse for one Kapalabhati pump second */
export function playKapalabhatiPulse(): void {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(660, now);
  osc.frequency.exponentialRampToValueAtTime(330, now + 0.09);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.1, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

/** Two-tone breath cue for Bhastrika: higher = inhale, lower = exhale */
export function playBhastrikaBreath(isInhale: boolean): void {
  tone({
    freq: isInhale ? 523.25 : 392,
    durationSec: 0.3,
    volume: 0.08,
    type: 'sine',
    attackSec: 0.015,
  });
}

/** Gentle bell for phase change; pitch varies by phase kind */
export function playBreathPhaseBell(kind: BreathPhaseKind): void {
  const freqByKind: Partial<Record<BreathPhaseKind, number>> = {
    inhale: 659.25, // E5 — rising
    'nadi-inhale-left': 587.33, // D5
    'nadi-inhale-right': 698.46, // F5
    'hold-out': 493.88,
    'hold-in': 493.88, // B4 — suspended
    'nadi-hold-left': 523.25, // C5
    'nadi-hold-right': 554.37, // C#5
    exhale: 440, // A4 — falling
    'nadi-exhale-left': 415.3, // G#4
    'nadi-exhale-right': 466.16, // A#4
    bhastrika: 739.99,
    kapalabhati: 739.99, // F#5 — active
    recovery: 523.25, // C5 — settled
    silence: 392, // G4 — deep calm
  };
  const freq = freqByKind[kind] ?? 523.25;
  tone({ freq, durationSec: 0.5, volume: 0.09, attackSec: 0.01 });
  tone({ freq: freq * 2, durationSec: 0.3, volume: 0.02, attackSec: 0.008 });
}

/** Very soft tick every 10s during breath holds (eyes-closed orientation) */
export function playHoldPulse(): void {
  tone({ freq: 880, durationSec: 0.14, volume: 0.045, attackSec: 0.008 });
}

/** Let the natural completion gong finish, then release its context. */
export function playFinalBreathBowl(): void {
  playBreathBowl(true);
  finalCtx = ctx;
  ctx = null;
  if (finalCtx) {
    finalCloseTimer = window.setTimeout(() => {
      closeContext(finalCtx);
      finalCtx = null;
      finalCloseTimer = null;
    }, 3100);
  }
}

/** Hard-stop the active session and any still-playing completion gong. */
export function closeBreathAudio(): void {
  stopFinalBowl();
  const old = ctx;
  ctx = null;
  closeContext(old);
}
