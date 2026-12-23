import { setBreathAudioActivity } from './breathAudioActivity';
import type { BreathPhaseKind } from './breathwork';

export type BreathCueMode = 'voice-sounds' | 'sounds' | 'voice' | 'silent';
export type BreathCuePreset = 'bowls' | 'wave' | 'zen';
export type CuePhase = 'inhale' | 'hold-in' | 'exhale' | 'hold-out' | 'rest';
export interface BreathCuePreferences { mode: BreathCueMode; preset: BreathCuePreset }
export const BREATH_CUE_STORAGE_KEY = 'bodyflow_breath_cues_v1';
const modes: BreathCueMode[] = ['voice-sounds', 'sounds', 'voice', 'silent'];
const presets: BreathCuePreset[] = ['bowls', 'wave', 'zen'];
export const cueModeHasVoice = (mode: BreathCueMode) => mode === 'voice-sounds' || mode === 'voice';
export const cueModeHasSound = (mode: BreathCueMode) => mode === 'voice-sounds' || mode === 'sounds';
export const cueModeFromFlags = (voice: boolean, sound: boolean): BreathCueMode => voice ? (sound ? 'voice-sounds' : 'voice') : (sound ? 'sounds' : 'silent');
export function loadBreathCuePreferences(legacyVoice = true): BreathCuePreferences {
  const fallback: BreathCuePreferences = { mode: legacyVoice ? 'voice-sounds' : 'sounds', preset: 'bowls' };
  try {
    const raw = window.localStorage.getItem(BREATH_CUE_STORAGE_KEY);
    if (!raw) return fallback;
    const data = JSON.parse(raw);
    return { mode: modes.includes(data?.mode) ? data.mode : fallback.mode, preset: presets.includes(data?.preset) ? data.preset : fallback.preset };
  } catch { return fallback; }
}
export function saveBreathCuePreferences(value: BreathCuePreferences): void {
  try { window.localStorage.setItem(BREATH_CUE_STORAGE_KEY, JSON.stringify(value)); } catch { /* Storage may be unavailable. */ }
}
export function cuePhaseForKind(kind: BreathPhaseKind): CuePhase | null {
  if (kind === 'inhale' || kind.startsWith('nadi-inhale')) return 'inhale';
  if (kind === 'exhale' || kind.startsWith('nadi-exhale')) return 'exhale';
  if (kind === 'hold-in' || kind.startsWith('nadi-hold')) return 'hold-in';
  if (kind === 'hold-out') return 'hold-out';
  if (kind === 'recovery') return 'rest';
  return null;
}

/** Independent cue output; it never changes background music volume. */
export function createBreathCueEngine(onActivity?: (active: boolean) => void) {
  let context: AudioContext | null = null;
  let limiter: DynamicsCompressorNode | null = null;
  const active = new Map<AudioScheduledSourceNode, GainNode>();
  let cueGeneration = 0;
  const stop = () => {
    cueGeneration++;
    onActivity?.(false);
    for (const [source, gain] of active) {
      try {
        const now = context?.currentTime ?? 0;
        if (context && typeof gain.gain.cancelAndHoldAtTime === 'function') {
          gain.gain.cancelAndHoldAtTime(now);
          gain.gain.linearRampToValueAtTime(0.0001, now + 0.035);
          source.stop(now + 0.04);
        } else if (context && typeof gain.gain.cancelScheduledValues === 'function' && typeof gain.gain.linearRampToValueAtTime === 'function') {
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(Math.max(0.0001, Math.min(gain.gain.value, 0.3)), now);
          gain.gain.linearRampToValueAtTime(0.0001, now + 0.035);
          source.stop(now + 0.04);
        } else source.stop();
      } catch { try { source.stop(); } catch { /* already stopped */ } }
    }
    active.clear();
  };
  const close = () => {
    stop();
    const old = context; context = null;
    limiter = null;
    if (old) { try { void old.close().catch(() => {}); } catch { /* already closed */ } }
  };
  // Call only from a click/tap. Playback never constructs a context on its own.
  const unlock = () => {
    if (typeof window === 'undefined') return;
    try {
      const Audio = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Audio) return;
      if (!context || context.state === 'closed') {
        context = new Audio();
        if (typeof context.createDynamicsCompressor === 'function') {
          try {
            limiter = context.createDynamicsCompressor();
            limiter.threshold.value = -10;
            limiter.knee.value = 8;
            limiter.ratio.value = 10;
            limiter.attack.value = 0.006;
            limiter.release.value = 0.2;
            limiter.connect(context.destination);
          } catch { limiter = null; } // Bounded oscillator levels remain safe without a compressor.
        }
      }
      if (context.state === 'suspended') void context.resume().catch(() => {});
    } catch { /* Unsupported or blocked audio is non-fatal. */ }
  };
  const play = (phase: CuePhase, preset: BreathCuePreset) => {
    const c = context;
    if (!c || c.state === 'closed') return;
    stop();
    try {
      const now = c.currentTime;
      const duration = preset === 'zen' ? 0.32 : preset === 'wave' ? 0.85 : 1.15;
      const pitch: Record<CuePhase, [number, number]> = { inhale: [330, 480], 'hold-in': [520, 520], exhale: [420, 270], 'hold-out': [220, 200], rest: [280, 260] };
      const [from, to] = pitch[phase];
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = preset === 'zen' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(to, now + duration * 0.8);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(preset === 'zen' ? 0.14 : preset === 'wave' ? 0.12 : 0.18, now + (preset === 'zen' ? 0.01 : 0.12));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain); gain.connect(limiter ?? c.destination); active.set(osc, gain);
      const generation = cueGeneration;
      osc.onended = () => { active.delete(osc); osc.disconnect(); gain.disconnect(); if (generation === cueGeneration) onActivity?.(false); };
      osc.start(now); osc.stop(now + duration + 0.02);
      onActivity?.(true);
      if (preset === 'bowls') {
        const partial = c.createOscillator(); const partialGain = c.createGain();
        partial.type = 'sine';
        partial.frequency.setValueAtTime(from * 2.01, now);
        partial.frequency.exponentialRampToValueAtTime(to * 2.01, now + duration * 0.8);
        partialGain.gain.setValueAtTime(0.0001, now);
        partialGain.gain.exponentialRampToValueAtTime(0.05, now + 0.08);
        partialGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.65);
        partial.connect(partialGain); partialGain.connect(limiter ?? c.destination); active.set(partial, partialGain);
        partial.onended = () => { active.delete(partial); partial.disconnect(); partialGain.disconnect(); };
        partial.start(now); partial.stop(now + duration + 0.02);
      }
      if (preset === 'wave' && (phase === 'inhale' || phase === 'exhale')) {
        const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * duration), c.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        const noise = c.createBufferSource(); const filter = c.createBiquadFilter(); const noiseGain = c.createGain();
        noise.buffer = buffer; filter.type = 'lowpass'; filter.frequency.setValueAtTime(phase === 'inhale' ? 450 : 1000, now);
        filter.frequency.exponentialRampToValueAtTime(phase === 'inhale' ? 1000 : 450, now + duration);
        noiseGain.gain.setValueAtTime(0.0001, now); noiseGain.gain.exponentialRampToValueAtTime(0.065, now + 0.18); noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        noise.connect(filter); filter.connect(noiseGain); noiseGain.connect(limiter ?? c.destination); active.set(noise, noiseGain);
        noise.onended = () => { active.delete(noise); noise.disconnect(); filter.disconnect(); noiseGain.disconnect(); };
        noise.start(now); noise.stop(now + duration + 0.02);
      }
    } catch { stop(); }
  };
  return { unlock, play, stop, close };
}
export const breathCueEngine = createBreathCueEngine(active => setBreathAudioActivity('cue', active));
