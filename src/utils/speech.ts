import { getExerciseCloudinaryFileName } from '../data/exercises';
import { unlockAudio } from './sound';

export const CLOUDINARY_VOICE_BASE_URL =
  'https://res.cloudinary.com/esaxqubt/video/upload';

export const VOICE_ENABLED_STORAGE_KEY = 'bodyflow_voice_enabled';
export const BG_MUSIC_BASE_VOLUME = 0.2;
const BG_MUSIC_DUCK_RATIO = 0.22; // Duck to ~22% of current music volume (within 20–25%)
const DUCK_DOWN_DURATION_MS = 180;
const DUCK_UP_DURATION_MS = 380;
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export interface VoiceCue {
  /** Ordered Cloudinary public IDs (without .mp3) to attempt before falling back */
  ids: string[];
  /** Fallback Russian phrase for speechSynthesis if MP3 is not uploaded yet */
  fallbackText: string;
}

export const VOICE_CUES = {
  start: {
    ids: ['voice-start'],
    fallbackText: 'Начинаем.',
  },
  introFullBody: {
    ids: ['voice-intro-fullbody'],
    fallbackText: '',
  },
  voiceOn: {
    ids: ['voice-voice-on'],
    fallbackText: 'Голос включён.',
  },
  rest: {
    ids: ['voice-rest'],
    fallbackText: 'Отдых.',
  },
  restNextExercise: {
    ids: ['voice-rest-next-exercise', 'voice-rest'],
    fallbackText: 'Отдых. Следующее упражнение —',
  },
  restNextSet: {
    ids: ['voice-rest-next-set', 'voice-rest'],
    fallbackText: 'Отдых. Следующий подход —',
  },
  countdown: {
    ids: ['voice-countdown-321', 'voice-countdown'],
    fallbackText: 'Три, два, один.',
  },
  finish: {
    ids: ['voice-finish'],
    fallbackText: 'Тренировка завершена. Отличная работа!',
  },
} as const satisfies Record<string, VoiceCue>;

export function getSetVoiceCue(setNumber: number): VoiceCue {
  return {
    ids: [`voice-set-${setNumber}`],
    fallbackText: `Подход ${setNumber}.`,
  };
}

export function getExerciseVoiceCue(exercise: {
  id: string;
  name: string;
}): VoiceCue {
  const cloudinarySlug = getExerciseCloudinaryFileName(exercise.id);
  const primaryId = `voice-${cloudinarySlug}`;
  const rawId = `voice-${exercise.id}`;
  const ids = primaryId === rawId ? [primaryId] : [primaryId, rawId];

  return {
    ids,
    fallbackText: exercise.name,
  };
}

export function getVoiceClipUrl(voiceId: string): string {
  return `${CLOUDINARY_VOICE_BASE_URL}/${voiceId}.mp3`;
}

export function loadVoiceEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(VOICE_ENABLED_STORAGE_KEY);
    if (saved === 'false') return false;
    if (saved === 'true') return true;
  } catch {
    // Ignore storage access errors
  }
  return true;
}

export function saveVoiceEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VOICE_ENABLED_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

// ============================================================================
// Single reusable Coach Voice HTMLAudioElement + Cache of missing MP3 URLs
// ============================================================================

let coachAudioElement: HTMLAudioElement | null = null;
let isCoachAudioUnlocked = false;
let activePlaybackToken = 0;
let activeClipCleanup: (() => void) | null = null;
const failedVoiceUrls = new Set<string>();

function getCoachAudioElement(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') {
    return null;
  }
  if (!coachAudioElement) {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = 1.0;
    audio.setAttribute('playsinline', '');
    audio.setAttribute('webkit-playsinline', '');
    coachAudioElement = audio;
  }
  return coachAudioElement;
}

// ============================================================================
// Smooth Background Music Audio Ducking
// ============================================================================

let registeredBgAudio: HTMLAudioElement | null = null;
let bgMusicBaseVolume = BG_MUSIC_BASE_VOLUME;
let isDucking = false;
let duckRafId: number | null = null;

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return BG_MUSIC_BASE_VOLUME;
  return Math.max(0, Math.min(1, value));
}

function setAudioVolumeSafely(audio: HTMLAudioElement | null, vol: number): void {
  if (!audio) return;
  try {
    audio.volume = clampVolume(vol);
  } catch {
    // Some mobile browsers (e.g. iOS Safari) treat HTMLAudioElement.volume as read-only
  }
}

export function getCurrentMusicTargetVolume(): number {
  return clampVolume(
    isDucking ? bgMusicBaseVolume * BG_MUSIC_DUCK_RATIO : bgMusicBaseVolume
  );
}

function animateBgMusicVolume(targetVolume: number, durationMs: number): void {
  if (typeof window === 'undefined') return;
  if (duckRafId !== null) {
    window.cancelAnimationFrame(duckRafId);
    duckRafId = null;
  }

  const audio = registeredBgAudio;
  if (!audio) return;

  const clampedTarget = clampVolume(targetVolume);
  const startVolume = clampVolume(audio.volume);

  if (Math.abs(startVolume - clampedTarget) < 0.002 || durationMs <= 0) {
    setAudioVolumeSafely(audio, clampedTarget);
    return;
  }

  const startTime = performance.now();

  const tick = (now: number) => {
    if (registeredBgAudio !== audio) {
      duckRafId = null;
      return;
    }

    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    // Smooth cubic ease-out
    const eased = 1 - Math.pow(1 - progress, 3);
    const nextVolume = startVolume + (clampedTarget - startVolume) * eased;
    setAudioVolumeSafely(audio, nextVolume);

    if (progress < 1) {
      duckRafId = window.requestAnimationFrame(tick);
    } else {
      duckRafId = null;
      setAudioVolumeSafely(audio, clampedTarget);
    }
  };

  duckRafId = window.requestAnimationFrame(tick);
}

function setMusicDucking(active: boolean): void {
  if (isDucking === active) return;
  isDucking = active;

  const target = active
    ? bgMusicBaseVolume * BG_MUSIC_DUCK_RATIO
    : bgMusicBaseVolume;
  const duration = active ? DUCK_DOWN_DURATION_MS : DUCK_UP_DURATION_MS;
  animateBgMusicVolume(target, duration);
}

export function registerBackgroundMusicElement(
  audio: HTMLAudioElement | null,
  baseVolume = BG_MUSIC_BASE_VOLUME
): void {
  bgMusicBaseVolume = clampVolume(baseVolume);
  registeredBgAudio = audio;
  if (audio) {
    setAudioVolumeSafely(audio, getCurrentMusicTargetVolume());
  }
}

// ============================================================================
// Silent SpeechSynthesis Fallback (used only if Cloudinary MP3 fails to load)
// ============================================================================

let cachedVoices: SpeechSynthesisVoice[] = [];
// Keep strong reference to active utterance to prevent Chromium GC bug
let activeUtterance: SpeechSynthesisUtterance | null = null;
let voicesSubscribed = false;

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

function loadVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  try {
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      cachedVoices = voices;
    }
    return cachedVoices;
  } catch {
    return [];
  }
}

export function warmUpSpeech(): void {
  if (!isSpeechSupported()) return;
  loadVoices();

  if (voicesSubscribed) return;
  voicesSubscribed = true;

  try {
    const prevHandler = window.speechSynthesis.onvoiceschanged;
    window.speechSynthesis.onvoiceschanged = (event) => {
      loadVoices();
      if (typeof prevHandler === 'function') {
        prevHandler.call(window.speechSynthesis, event);
      }
    };
  } catch {
    // Ignore onvoiceschanged assignment issues in restricted browsers
  }
}

const PREFERRED_VOICE_KEYWORDS = [
  'natural',
  'neural',
  'online',
  'google',
  'svetlana',
  'dmitry',
  'milena',
  'yuri',
] as const;

function pickRussianVoice(): SpeechSynthesisVoice | null {
  const voices = loadVoices();
  if (voices.length === 0) return null;

  const ruVoices = voices.filter((voice) =>
    voice.lang.toLowerCase().includes('ru')
  );
  if (ruVoices.length === 0) return null;

  for (const keyword of PREFERRED_VOICE_KEYWORDS) {
    const match = ruVoices.find((voice) =>
      voice.name.toLowerCase().includes(keyword)
    );
    if (match) return match;
  }

  return ruVoices[0] ?? null;
}

function cancelSpeechSynthesis(): void {
  if (!isSpeechSupported()) return;
  activeUtterance = null;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis errors in restricted environments
  }
}

function speakFallbackPromise(text: string, token: number): Promise<void> {
  return new Promise((resolve) => {
    if (token !== activePlaybackToken) {
      resolve();
      return;
    }

    const trimmed = text.trim();
    if (!trimmed || !isSpeechSupported()) {
      resolve();
      return;
    }

    warmUpSpeech();

    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      if (synth.paused) {
        synth.resume();
      }

      const utterance = new SpeechSynthesisUtterance(trimmed);
      utterance.lang = 'ru-RU';
      utterance.rate = 0.95;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      const russianVoice = pickRussianVoice();
      if (russianVoice) {
        utterance.voice = russianVoice;
      }

      let finished = false;
      const safetyTimeoutId = window.setTimeout(() => {
        finish();
      }, Math.max(4000, trimmed.length * 140));

      const finish = () => {
        if (finished) return;
        finished = true;
        window.clearTimeout(safetyTimeoutId);
        if (activeUtterance === utterance) {
          activeUtterance = null;
        }
        resolve();
      };

      utterance.onend = finish;
      utterance.onerror = finish;

      activeUtterance = utterance;
      synth.speak(utterance);
    } catch {
      resolve();
    }
  });
}

// ============================================================================
// Core MP3 Playback & Mobile Unlock Engine
// ============================================================================

/**
 * Unlocks Web Audio & the singleton coach HTMLAudioElement inside a direct user
 * interaction (e.g. clicking "Начать тренировку") so iOS Safari and Android
 * Chrome allow timer-driven voice prompts throughout the workout.
 */
export function unlockVoiceAudio(): void {
  unlockAudio();
  warmUpSpeech();

  const audio = getCoachAudioElement();
  if (!audio || isCoachAudioUnlocked) return;

  try {
    const wasPlaying = !audio.paused && Boolean(audio.currentSrc || audio.src);
    if (wasPlaying) {
      isCoachAudioUnlocked = true;
      return;
    }

    audio.src = SILENT_WAV_DATA_URI;
    audio.volume = 0.01;
    const playPromise = audio.play();
    isCoachAudioUnlocked = true;

    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (audio.src === SILENT_WAV_DATA_URI) {
            audio.pause();
            audio.currentTime = 0;
            audio.volume = 1.0;
          }
        })
        .catch(() => {
          if (audio.src !== SILENT_WAV_DATA_URI) return;
          isCoachAudioUnlocked = false;
          audio.volume = 1.0;
        });
    } else {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = 1.0;
    }
  } catch {
    // Ignore unlock failures on restricted platforms
  }
}

function stopCoachAudioElement(): void {
  if (activeClipCleanup) {
    const cleanup = activeClipCleanup;
    activeClipCleanup = null;
    cleanup();
  }

  const audio = coachAudioElement;
  if (!audio) return;

  try {
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio.currentTime = 0;
  } catch {
    // Ignore pause/reset errors
  }
}

/**
 * Stops any currently playing voice MP3 or fallback speech immediately
 * and smoothly restores background music volume.
 */
export function stopVoice(): void {
  activePlaybackToken += 1;
  stopCoachAudioElement();
  cancelSpeechSynthesis();
  setMusicDucking(false);
}

/** Backwards-compatible alias */
export const stopSpeech = stopVoice;

/**
 * Attempts to play a single Cloudinary MP3 URL using the singleton audio element.
 * Resolves `true` if the MP3 played through to completion (`onended`),
 * or `false` if the file failed to load / play so the caller can try the next
 * candidate or fall back to speechSynthesis silently.
 */
function playSingleMp3Url(url: string, token: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (token !== activePlaybackToken) {
      resolve(true);
      return;
    }

    if (failedVoiceUrls.has(url)) {
      resolve(false);
      return;
    }

    const audio = getCoachAudioElement();
    if (!audio) {
      resolve(false);
      return;
    }

    let settled = false;

    const cleanup = () => {
      audio.onended = null;
      audio.onerror = null;
      if (activeClipCleanup === cleanup) {
        activeClipCleanup = null;
      }
    };

    const settle = (ok: boolean) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(ok);
    };

    activeClipCleanup = () => settle(true);

    audio.onended = () => {
      settle(true);
    };

    audio.onerror = () => {
      if (token === activePlaybackToken) {
        failedVoiceUrls.add(url);
      }
      settle(false);
    };

    try {
      audio.pause();
      audio.volume = 1.0;
      audio.src = url;
      audio.currentTime = 0;

      const playPromise = audio.play();
      isCoachAudioUnlocked = true;

      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err: unknown) => {
          const errName =
            err instanceof Error
              ? err.name
              : typeof err === 'object' && err !== null && 'name' in err
                ? String((err as { name?: unknown }).name)
                : '';

          if (errName === 'AbortError') {
            // Interrupted intentionally by a newer voice cue or stopVoice()
            settle(true);
            return;
          }

          if (errName === 'NotSupportedError') {
            failedVoiceUrls.add(url);
          }

          settle(false);
        });
      }
    } catch {
      settle(false);
    }
  });
}

async function playSingleCue(cue: VoiceCue, token: number): Promise<void> {
  if (token !== activePlaybackToken) return;

  for (const id of cue.ids) {
    if (token !== activePlaybackToken) return;
    const url = getVoiceClipUrl(id);
    if (failedVoiceUrls.has(url)) continue;

    const played = await playSingleMp3Url(url, token);
    if (played || token !== activePlaybackToken) {
      return;
    }
  }

  // All MP3 candidates missing/unavailable -> quiet fallback to speechSynthesis
  if (token === activePlaybackToken && cue.fallbackText) {
    await speakFallbackPromise(cue.fallbackText, token);
  }
}

/**
 * Plays one or more voice cues sequentially through the single coach audio
 * element with smooth background music ducking and automatic speechSynthesis
 * fallback if any MP3 is not yet uploaded to Cloudinary.
 *
 * Notice: the very first MP3 `audio.play()` is invoked synchronously inside
 * this call (before any await resolves), so calling it inside a click handler
 * reliably unlocks audio on iPhone (iOS Safari) and Android browsers.
 */
export function playVoiceSequence(cues: VoiceCue[]): void {
  const validCues = cues.filter(
    (cue) => cue.ids.length > 0 || cue.fallbackText.trim().length > 0
  );
  if (validCues.length === 0) return;

  activePlaybackToken += 1;
  const token = activePlaybackToken;

  stopCoachAudioElement();
  cancelSpeechSynthesis();
  setMusicDucking(true);

  const runQueue = async () => {
    try {
      for (const cue of validCues) {
        if (token !== activePlaybackToken) return;
        await playSingleCue(cue, token);
      }
    } finally {
      if (token === activePlaybackToken) {
        setMusicDucking(false);
      }
    }
  };

  void runQueue();
}

export function playVoiceCue(cue: VoiceCue): void {
  playVoiceSequence([cue]);
}

export type VoiceMp3Outcome = 'ended' | 'error' | 'cancelled';

const INTRO_LOAD_STALL_TIMEOUT_MS = 5000;

/**
 * Plays a single pre-recorded Cloudinary MP3 by Public ID (without speechSynthesis fallback),
 * applying smooth background music ducking and reporting whether it ended naturally,
 * failed to load/play, or was cancelled.
 *
 * Returns a token-scoped cancel function that stops playback only if this clip is still active.
 */
export function playVoiceMp3Once(
  voiceId: string,
  onComplete: (outcome: VoiceMp3Outcome) => void
): () => void {
  const url = getVoiceClipUrl(voiceId);

  activePlaybackToken += 1;
  const token = activePlaybackToken;

  stopCoachAudioElement();
  cancelSpeechSynthesis();

  if (failedVoiceUrls.has(url)) {
    onComplete('error');
    return () => {};
  }

  const audio = getCoachAudioElement();
  if (!audio) {
    onComplete('error');
    return () => {};
  }

  setMusicDucking(true);

  let settled = false;
  let loadStallTimerId: number | null = null;

  const clearLoadStallTimer = () => {
    if (loadStallTimerId !== null) {
      window.clearTimeout(loadStallTimerId);
      loadStallTimerId = null;
    }
  };

  const cleanupListeners = () => {
    clearLoadStallTimer();
    audio.onended = null;
    audio.onerror = null;
    audio.onplaying = null;
    if (activeClipCleanup === cancelActiveClip) {
      activeClipCleanup = null;
    }
  };

  const finish = (outcome: VoiceMp3Outcome) => {
    if (settled) return;
    settled = true;
    cleanupListeners();

    // Notify caller BEFORE un-ducking so chained follow-up cues (e.g. exercise name)
    // can seamlessly keep music ducked without a brief volume spike in between.
    onComplete(outcome);

    if (token === activePlaybackToken) {
      setMusicDucking(false);
    }
  };

  const cancelActiveClip = () => {
    finish('cancelled');
  };

  activeClipCleanup = cancelActiveClip;

  audio.onplaying = () => {
    clearLoadStallTimer();
  };

  audio.onended = () => {
    finish('ended');
  };

  audio.onerror = () => {
    if (token === activePlaybackToken) {
      failedVoiceUrls.add(url);
    }
    finish('error');
  };

  loadStallTimerId = window.setTimeout(() => {
    if (!settled && token === activePlaybackToken && audio.currentTime === 0) {
      try {
        audio.pause();
      } catch {
        // Ignore pause errors
      }
      finish('error');
    }
  }, INTRO_LOAD_STALL_TIMEOUT_MS);

  try {
    audio.pause();
    audio.volume = 1.0;
    audio.src = url;
    audio.currentTime = 0;

    const playPromise = audio.play();
    isCoachAudioUnlocked = true;

    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err: unknown) => {
        const errName =
          err instanceof Error
            ? err.name
            : typeof err === 'object' && err !== null && 'name' in err
              ? String((err as { name?: unknown }).name)
              : '';

        if (errName === 'AbortError') {
          finish('cancelled');
          return;
        }

        if (errName === 'NotSupportedError') {
          failedVoiceUrls.add(url);
        }

        finish('error');
      });
    }
  } catch {
    finish('error');
  }

  return () => {
    if (settled) return;
    settled = true;
    cleanupListeners();
    if (token === activePlaybackToken) {
      stopVoice();
    }
  };
}

/**
 * Legacy helper kept for direct Russian TTS playback with music ducking.
 */
export function speakRussian(text: string): void {
  const trimmed = text.trim();
  if (!trimmed) return;
  playVoiceSequence([{ ids: [], fallbackText: trimmed }]);
}
