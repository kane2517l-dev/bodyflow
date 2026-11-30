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
