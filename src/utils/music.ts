export type MusicTrackId = 'calm-flow' | 'deep-relax' | 'light-rhythm';

export interface MusicTrack {
  id: MusicTrackId;
  title: string;
  subtitle: string;
  url: string;
}

export const MUSIC_TRACK_STORAGE_KEY = 'bodyflow_music_track';

export const DEFAULT_MUSIC_TRACK_ID: MusicTrackId = 'calm-flow';

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'calm-flow',
    title: 'Спокойный поток',
    subtitle: 'Мягкий фоновый эмбиент',
    url: 'https://res.cloudinary.com/esaxqubt/video/upload/v1795949824/bg-music.mp3.mp3',
  },
  {
    id: 'deep-relax',
    title: 'Глубокий релакс',
    subtitle: 'Плавный фон для расслабления',
    url: 'https://res.cloudinary.com/esaxqubt/video/upload/v1796035091/relax.mp3',
  },
  {
    id: 'light-rhythm',
    title: 'Лёгкий ритм',
    subtitle: 'Ненавязчивый бодрый темп',
    url: 'https://res.cloudinary.com/esaxqubt/video/upload/v1796035092/light.mp3',
  },
];

export function loadSelectedMusicTrackId(): MusicTrackId {
  if (typeof window === 'undefined') return DEFAULT_MUSIC_TRACK_ID;
  try {
    const saved = window.localStorage.getItem(MUSIC_TRACK_STORAGE_KEY);
    if (
      saved === 'calm-flow' ||
      saved === 'deep-relax' ||
      saved === 'light-rhythm'
    ) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_MUSIC_TRACK_ID;
}

export function saveSelectedMusicTrackId(trackId: MusicTrackId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MUSIC_TRACK_STORAGE_KEY, trackId);
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function getMusicTrackById(trackId: MusicTrackId): MusicTrack {
  return (
    MUSIC_TRACKS.find((track) => track.id === trackId) ?? MUSIC_TRACKS[0]
  );
}

// Breath music is intentionally independent of workout-player settings and voice gain.
import { subscribeBreathAudioActivity, type BreathAudioActivity } from './breathAudioActivity';
import { cueModeHasSound, cueModeHasVoice, type BreathCueMode } from './breathCueAudio';

export interface BreathMusicPreferences { enabled: boolean; baseVolume: number }
export const BREATH_MUSIC_STORAGE_KEY = 'bodyflow_breath_music_v1';
export const DEFAULT_BREATH_MUSIC: BreathMusicPreferences = { enabled: false, baseVolume: 0.2 };
const clampMusicVolume = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : DEFAULT_BREATH_MUSIC.baseVolume;
export function loadBreathMusicPreferences(): BreathMusicPreferences {
  try {
    const raw = window.localStorage.getItem(BREATH_MUSIC_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_BREATH_MUSIC };
    const data = JSON.parse(raw);
    return { enabled: typeof data?.enabled === 'boolean' ? data.enabled : false, baseVolume: typeof data?.baseVolume === 'number' ? clampMusicVolume(data.baseVolume) : DEFAULT_BREATH_MUSIC.baseVolume };
  } catch { return { ...DEFAULT_BREATH_MUSIC }; }
}
export function saveBreathMusicPreferences(value: BreathMusicPreferences): void {
  try { window.localStorage.setItem(BREATH_MUSIC_STORAGE_KEY, JSON.stringify({ enabled: value.enabled, baseVolume: clampMusicVolume(value.baseVolume) })); } catch { /* Private mode or storage unavailable. */ }
}
export function getBreathMusicMultiplier(mode: BreathCueMode, activity: BreathAudioActivity = { voice: false, cue: false }): number {
  const voice = cueModeHasVoice(mode), sounds = cueModeHasSound(mode);
  const base = voice ? (sounds ? 0.4 : 0.45) : (sounds ? 0.75 : 1);
  return base * (voice && activity.voice ? 0.65 : 1) * (sounds && activity.cue ? 0.8 : 1);
}
export function getBreathMusicBalanceLabel(mode: BreathCueMode): string {
  return cueModeHasVoice(mode) ? 'Автобаланс под голос' : cueModeHasSound(mode) ? 'Автобаланс под звуки' : 'Полная громкость';
}

/** Owns an HTML audio element only for breath practice; never touches workout audio. */
export function createBreathMusicPlayer() {
  let audio: HTMLAudioElement | null = null;
  let track = '';
  let preferences = { ...DEFAULT_BREATH_MUSIC };
  let mode: BreathCueMode = 'voice-sounds';
  let activity: BreathAudioActivity = { voice: false, cue: false };
  let running = false;
  let ramp: ReturnType<typeof setInterval> | null = null;
  let playGeneration = 0;
  const unsubscribe = subscribeBreathAudioActivity(next => { activity = next; updateVolume(); });
  function clearRamp() { if (ramp !== null) clearInterval(ramp); ramp = null; }
  function setVolume(value: number) { if (audio) try { audio.volume = clampMusicVolume(value); } catch { /* Some platforms do not expose volume control. */ } }
  function updateVolume() {
    clearRamp();
    if (!audio || !running || !preferences.enabled) return;
    const start = Number.isFinite(audio.volume) ? audio.volume : 0;
    const target = clampMusicVolume(preferences.baseVolume * getBreathMusicMultiplier(mode, activity));
    let step = 0;
    ramp = setInterval(() => {
      if (!audio) { clearRamp(); return; }
      step += 1;
      setVolume(start + (target - start) * Math.min(step / 8, 1));
      if (step >= 8) clearRamp();
    }, 25);
  }
  function silence() {
    playGeneration++;
    clearRamp();
    if (audio) { setVolume(0); try { audio.pause(); } catch { /* Media may already be gone. */ } }
  }
  function play() {
    if (!running || !preferences.enabled || !track || typeof Audio === 'undefined') return;
    try {
      if (!audio) { audio = new Audio(track); audio.loop = true; audio.preload = 'auto'; audio.setAttribute('playsinline', ''); }
      setVolume(0);
      const element = audio;
      const generation = ++playGeneration;
      const promise = element.play();
      if (promise) void promise.then(() => {
        if (generation !== playGeneration && (!running || !preferences.enabled || audio !== element)) element.pause();
      }).catch(() => { /* Autoplay or network failures must not affect practice. */ });
      updateVolume();
    } catch { /* Playback is optional. */ }
  }
  return {
    configure(next: BreathMusicPreferences, nextMode: BreathCueMode) {
      const wasEnabled = preferences.enabled;
      preferences = { enabled: next.enabled, baseVolume: clampMusicVolume(next.baseVolume) };
      mode = nextMode;
      if (!next.enabled) silence();
      else if (!wasEnabled && running) play();
      else updateVolume();
    },
    start(url: string) {
      if (track !== url && audio) { silence(); try { audio.currentTime = 0; } catch { /* ignored */ } audio = null; }
      track = url; running = true; play();
    },
    pause() { running = false; silence(); },
    resume() { if (running) return; running = true; play(); },
    stop() { running = false; silence(); if (audio) try { audio.currentTime = 0; } catch { /* ignored */ } },
    dispose() { running = false; silence(); if (audio) try { audio.currentTime = 0; } catch { /* ignored */ } audio = null; unsubscribe(); },
  };
}
