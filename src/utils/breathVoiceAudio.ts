import type { BreathFlatPhase, BreathStageKind } from './breathwork';

const BASE_URL = 'https://res.cloudinary.com/esaxqubt/video/upload/f_auto,q_auto/breath-voice';
const VOICE_PREFERENCE_KEY = 'bodyflow_breath_voice_enabled';
const MAX_PRELOADED = 2;
const STALL_TIMEOUT_MS = 6000;

export type BreathVoiceClip =
  | 'practice-start' | 'practice-pause' | 'practice-resume' | 'practice-finish'
  | 'stage-1-ujjayi' | 'stage-2-kapalabhati-hold' | 'stage-3-bhastrika-hold'
  | 'stage-4-nadi-shodhana' | 'stage-5-bhramari' | 'stage-6-antar-mauna'
  | 'inhale' | 'inhale-deep' | 'inhale-smooth' | 'inhale-right' | 'inhale-left'
  | 'exhale' | 'exhale-long' | 'exhale-sharp' | 'exhale-right' | 'exhale-left'
  | 'hold' | 'hold-locks' | 'hum' | 'silence';

const STAGE_CLIPS: Record<BreathStageKind, BreathVoiceClip> = {
  udjayi: 'stage-1-ujjayi',
  kapalabhati: 'stage-2-kapalabhati-hold',
  bhastrika: 'stage-3-bhastrika-hold',
  'nadi-shodhana': 'stage-4-nadi-shodhana',
  brahmari: 'stage-5-bhramari',
  'antar-mauna': 'stage-6-antar-mauna',
};

export function getBreathStageVoice(kind: BreathStageKind): BreathVoiceClip {
  return STAGE_CLIPS[kind];
}

export function getBreathPhaseVoice(entry: BreathFlatPhase): BreathVoiceClip {
  switch (entry.phase.kind) {
    case 'inhale': return entry.stage.kind === 'udjayi' ? 'inhale-smooth' : 'inhale';
    case 'exhale': return entry.stage.kind === 'brahmari' ? 'hum' : entry.stage.kind === 'udjayi' ? 'exhale-long' : 'exhale';
    case 'kapalabhati': return 'exhale-sharp';
    case 'bhastrika': return 'inhale-deep';
    case 'hold-in': return entry.stage.kind === 'kapalabhati' || entry.stage.kind === 'bhastrika' ? 'hold-locks' : 'hold';
    case 'nadi-hold-left':
    case 'nadi-hold-right': return 'hold';
    case 'nadi-inhale-left': return 'inhale-left';
    case 'nadi-inhale-right': return 'inhale-right';
    case 'nadi-exhale-left': return 'exhale-left';
    case 'nadi-exhale-right': return 'exhale-right';
    case 'recovery': return 'inhale-smooth';
    case 'silence': return 'silence';
  }
}

export function loadBreathVoiceEnabled(): boolean {
  try { return typeof window === 'undefined' || window.localStorage.getItem(VOICE_PREFERENCE_KEY) !== 'false'; }
  catch { return true; }
}

export function saveBreathVoiceEnabled(enabled: boolean): void {
  try { window.localStorage.setItem(VOICE_PREFERENCE_KEY, String(enabled)); }
  catch { /* Storage may be unavailable. */ }
}

// One reusable playback element preserves the user's audio gesture on iOS.
let player: HTMLAudioElement | null = null;
let generation = 0;
let timeoutId: ReturnType<typeof setTimeout> | null = null;
const preloaded = new Map<BreathVoiceClip, HTMLAudioElement>();

function urlFor(clip: BreathVoiceClip): string { return `${BASE_URL}/${clip}.mp3`; }

function getPlayer(): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  try {
    if (!player) {
      player = new Audio();
      player.preload = 'auto';
      player.setAttribute('playsinline', '');
    }
    return player;
  } catch { return null; }
}

/** Warm only the next few clips; keep the cache bounded on mobile. */
export function preloadBreathVoice(clips: BreathVoiceClip[]): void {
  if (typeof Audio === 'undefined') return;
  for (const clip of clips) {
    if (preloaded.has(clip)) continue;
    try {
      while (preloaded.size >= MAX_PRELOADED) {
        const oldest = preloaded.keys().next().value as BreathVoiceClip;
        const audio = preloaded.get(oldest)!;
        audio.pause();
        audio.removeAttribute('src');
        preloaded.delete(oldest);
      }
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = urlFor(clip);
      preloaded.set(clip, audio);
    } catch { /* Network and browser restrictions must not affect practice. */ }
  }
}

export function getBreathVoiceGeneration(): number { return generation; }

/** Cancel playback and any queued clips; optional generation protects a newer session. */
export function stopBreathVoice(expectedGeneration?: number): void {
  if (expectedGeneration !== undefined && expectedGeneration !== generation) return;
  generation += 1;
  if (timeoutId !== null) clearTimeout(timeoutId);
  timeoutId = null;
  if (!player) return;
  player.onended = null;
  player.onerror = null;
  player.onplaying = null;
  try { player.pause(); player.currentTime = 0; } catch { /* Ignore media errors. */ }
}

/** Replaces the previous cue; queued intros never block the practice timer. */
export function playBreathVoiceSequence(clips: BreathVoiceClip[]): number {
  stopBreathVoice();
  const token = generation;
  const audio = getPlayer();
  if (!audio || clips.length === 0) return token;
  preloadBreathVoice(clips.slice(1, 3));

  const playAt = (index: number) => {
    if (generation !== token || index >= clips.length) return;
    let settled = false;
    const next = () => {
      if (settled || generation !== token) return;
      settled = true;
      if (timeoutId !== null) clearTimeout(timeoutId);
      timeoutId = null;
      audio.onended = null;
      audio.onerror = null;
      audio.onplaying = null;
      try { audio.pause(); audio.currentTime = 0; } catch { /* Ignore media errors. */ }
      playAt(index + 1);
    };
    try {
      audio.src = urlFor(clips[index]);
      audio.onended = next;
      audio.onerror = next;
      audio.onplaying = () => { if (generation === token && timeoutId !== null) { clearTimeout(timeoutId); timeoutId = null; } };
      timeoutId = setTimeout(next, STALL_TIMEOUT_MS);
      const promise = audio.play();
      if (promise) void promise.catch(next);
    } catch { next(); }
  };
  playAt(0);
  return token;
}
