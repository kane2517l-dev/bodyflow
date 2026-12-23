import { setBreathAudioActivity } from './breathAudioActivity';
import type { BreathFlatPhase, BreathStageKind } from './breathwork';

// The supplied Cloudinary delivery URL uses root-level public IDs, not a breath-voice folder.
const BASE_URL = 'https://res.cloudinary.com/esaxqubt/video/upload/v1797279871';
const VOICE_PREFERENCE_KEY = 'bodyflow_breath_voice_enabled';
const STALL_TIMEOUT_MS = 8000;
const MAX_PLAYBACK_MS = 120000;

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

export function getBreathPhaseVoice(entry: BreathFlatPhase, custom = false): BreathVoiceClip {
  switch (entry.phase.kind) {
    case 'inhale': return !custom && entry.stage.kind === 'udjayi' ? 'inhale-smooth' : 'inhale';
    case 'exhale': return !custom && entry.stage.kind === 'brahmari' ? 'hum' : !custom && entry.stage.kind === 'udjayi' ? 'exhale-long' : 'exhale';
    case 'kapalabhati': return 'exhale-sharp';
    case 'bhastrika': return 'inhale-deep';
    case 'hold-out': return 'hold';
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

// A generation invalidates pending callbacks when the session changes.
let currentAudio: HTMLAudioElement | null = null;
let generation = 0;
let timeoutId: ReturnType<typeof setTimeout> | null = null;
let introActive = false;
let pendingPhase: BreathVoiceClip | null = null;

function urlFor(clip: BreathVoiceClip): string { return `${BASE_URL}/${clip}.mp3`; }

export function getBreathVoiceGeneration(): number { return generation; }

/** Cancel playback, including any queued clips and obsolete phase commands. */
export function stopBreathVoice(expectedGeneration?: number): void {
  if (expectedGeneration !== undefined && expectedGeneration !== generation) return;
  generation += 1;
  setBreathAudioActivity('voice', false);
  introActive = false;
  pendingPhase = null;
  if (timeoutId !== null) clearTimeout(timeoutId);
  timeoutId = null;
  if (!currentAudio) return;
  const audio = currentAudio;
  currentAudio = null;
  audio.onended = null;
  audio.onerror = null;
  audio.onplaying = null;
  try { audio.pause(); audio.currentTime = 0; } catch { /* The browser may have released the media. */ }
}

/** Intro sequences take priority over phase changes, but not over pause or stage changes. */
export function playBreathVoiceSequence(clips: BreathVoiceClip[], protectIntro = false, onComplete?: () => void): number {
  stopBreathVoice();
  const token = generation;
  introActive = protectIntro;
  if (typeof Audio === 'undefined' || (typeof navigator !== 'undefined' && navigator.onLine === false) || clips.length === 0) {
    introActive = false;
    queueMicrotask(() => { if (generation === token) onComplete?.(); });
    return token;
  }

  const playAt = (index: number) => {
    if (generation !== token) return;
    if (index >= clips.length) {
      introActive = false;
      const phase = pendingPhase;
      pendingPhase = null;
      if (phase) playBreathVoiceSequence([phase]);
      else if (onComplete) queueMicrotask(() => { if (generation === token) onComplete(); });
      return;
    }
    const url = urlFor(clips[index]);
    let audio: HTMLAudioElement;
    try {
      audio = new Audio(url);
    } catch (error) {
      console.warn('[breathVoice]', url, error);
      playAt(index + 1);
      return;
    }
    currentAudio = audio;
    audio.preload = 'auto';
    audio.setAttribute('playsinline', '');
    let settled = false;
    const next = () => {
      if (settled || generation !== token) return;
      settled = true;
      setBreathAudioActivity('voice', false);
      if (timeoutId !== null) clearTimeout(timeoutId);
      timeoutId = null;
      audio.onended = null;
      audio.onerror = null;
      audio.onplaying = null;
      try { audio.pause(); audio.currentTime = 0; } catch { /* Ignore media errors. */ }
      if (currentAudio === audio) currentAudio = null;
      playAt(index + 1);
    };
    audio.onended = next;
    audio.onerror = (event) => {
      if (generation !== token || settled) return;
      console.warn('[breathVoice]', url, audio.error ?? event);
      next();
    };
    audio.onplaying = () => {
      if (generation !== token || settled) return;
      setBreathAudioActivity('voice', true);
      if (timeoutId !== null) clearTimeout(timeoutId);
      const durationMs = Number.isFinite(audio.duration) && audio.duration > 0
        ? Math.min(MAX_PLAYBACK_MS, Math.max(5000, audio.duration * 1000 + 3000))
        : MAX_PLAYBACK_MS;
      timeoutId = setTimeout(() => {
        console.warn('[breathVoice]', url, new Error('Audio playback did not finish in time'));
        next();
      }, durationMs);
    };
    timeoutId = setTimeout(() => {
      if (generation !== token || settled) return;
      console.warn('[breathVoice]', url, new Error('Audio playback did not start in time'));
      next();
    }, STALL_TIMEOUT_MS);
    try {
      const promise = audio.play();
      if (promise) void promise.catch((error: unknown) => {
        if (generation !== token || settled) return;
        console.warn('[breathVoice]', url, error);
        next();
      });
    } catch (error) {
      console.warn('[breathVoice]', url, error);
      next();
    }
  };
  playAt(0);
  return token;
}

/** Retain only the current phase while an introduction is speaking. */
export function playBreathPhaseVoice(clip: BreathVoiceClip): void {
  if (introActive) pendingPhase = clip;
  else playBreathVoiceSequence([clip]);
}
