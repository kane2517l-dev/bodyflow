export type AvatarGender = 'm' | 'f';

export type SilhouetteLevelNumber = 1 | 2 | 3 | 4;

export interface SilhouetteLevelInfo {
  level: SilhouetteLevelNumber;
  title: string;
  minWorkouts: number;
  nextLevelWorkouts: number | null;
  completedWorkouts: number;
  progressPercent: number;
  isMaxLevel: boolean;
}

export interface SilhouetteStageSpec {
  level: SilhouetteLevelNumber;
  title: string;
  minWorkouts: number;
  rangeLabel: string;
  unlockRequirementLabel: string;
}

export const SILHOUETTE_LEVELS: SilhouetteStageSpec[] = [
  {
    level: 1,
    title: 'Старт',
    minWorkouts: 0,
    rangeLabel: '0–4 трен.',
    unlockRequirementLabel: 'Доступно сразу',
  },
  {
    level: 2,
    title: 'Тонус',
    minWorkouts: 5,
    rangeLabel: '5–14 трен.',
    unlockRequirementLabel: 'От 5 тренировок',
  },
  {
    level: 3,
    title: 'Атлет',
    minWorkouts: 15,
    rangeLabel: '15–29 трен.',
    unlockRequirementLabel: 'От 15 тренировок',
  },
  {
    level: 4,
    title: 'Профи',
    minWorkouts: 30,
    rangeLabel: '30+ трен.',
    unlockRequirementLabel: 'От 30 тренировок',
  },
];

export const COMPLETED_WORKOUTS_STORAGE_KEY = 'bodyflow_completed_workouts';
export const AVATAR_GENDER_STORAGE_KEY = 'bodyflow_avatar_gender';

const CLOUDINARY_AVATAR_BASE =
  'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto';

export function loadCompletedWorkoutsCount(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(COMPLETED_WORKOUTS_STORAGE_KEY);
    if (raw === null) return 0;
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed < 0) return 0;
    return parsed;
  } catch {
    return 0;
  }
}

export function saveCompletedWorkoutsCount(count: number): void {
  if (typeof window === 'undefined') return;
  try {
    const safeCount = Math.max(0, Math.floor(count));
    window.localStorage.setItem(
      COMPLETED_WORKOUTS_STORAGE_KEY,
      String(safeCount)
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function loadAvatarGender(): AvatarGender {
  if (typeof window === 'undefined') return 'm';
  try {
    const raw = window.localStorage.getItem(AVATAR_GENDER_STORAGE_KEY);
    if (raw === 'f') return 'f';
    return 'm';
  } catch {
    return 'm';
  }
}

export function saveAvatarGender(gender: AvatarGender): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AVATAR_GENDER_STORAGE_KEY, gender);
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function getSilhouetteLevelInfo(
  completedWorkouts: number
): SilhouetteLevelInfo {
  const safeCount = Math.max(0, Math.floor(completedWorkouts));

  if (safeCount >= 30) {
    return {
      level: 4,
      title: 'Профи',
      minWorkouts: 30,
      nextLevelWorkouts: null,
      completedWorkouts: safeCount,
      progressPercent: 100,
      isMaxLevel: true,
    };
  }

  if (safeCount >= 15) {
    return {
      level: 3,
      title: 'Атлет',
      minWorkouts: 15,
      nextLevelWorkouts: 30,
      completedWorkouts: safeCount,
      progressPercent: Math.min(100, Math.round((safeCount / 30) * 100)),
      isMaxLevel: false,
    };
  }

  if (safeCount >= 5) {
    return {
      level: 2,
      title: 'Тонус',
      minWorkouts: 5,
      nextLevelWorkouts: 15,
      completedWorkouts: safeCount,
      progressPercent: Math.min(100, Math.round((safeCount / 15) * 100)),
      isMaxLevel: false,
    };
  }

  return {
    level: 1,
    title: 'Старт',
    minWorkouts: 0,
    nextLevelWorkouts: 5,
    completedWorkouts: safeCount,
    progressPercent: Math.min(100, Math.round((safeCount / 5) * 100)),
    isMaxLevel: false,
  };
}

export function getSilhouetteImageUrl(
  gender: AvatarGender,
  level: SilhouetteLevelNumber
): string {
  return `${CLOUDINARY_AVATAR_BASE}/avatar-v2-${gender}-${level}`;
}

export function pluralizeWorkoutsCount(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'тренировка';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return 'тренировки';
  }
  return 'тренировок';
}

export function formatLevelProgressText(info: SilhouetteLevelInfo): string {
  if (info.isMaxLevel || info.nextLevelWorkouts === null) {
    return `Уровень ${info.level}: ${info.title} • ${info.completedWorkouts} ${pluralizeWorkoutsCount(info.completedWorkouts)} · Макс. уровень`;
  }
  return `Уровень ${info.level}: ${info.title} • ${info.completedWorkouts} / ${info.nextLevelWorkouts} тренировок`;
}
