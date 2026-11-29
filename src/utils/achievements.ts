import { SavedWorkoutRecord, getLocalDayKey } from './storage';

export type AchievementIconKey =
  | 'sparkles'
  | 'flame'
  | 'sunrise'
  | 'zap'
  | 'compass'
  | 'moon'
  | 'award'
  | 'trophy';

export type AchievementAccent =
  | 'amber'
  | 'orange'
  | 'emerald'
  | 'blue'
  | 'violet'
  | 'teal';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon: AchievementIconKey;
  accent: AchievementAccent;
  target: number;
  unitLabel: string;
}

export interface AchievementStatus extends AchievementDefinition {
  unlocked: boolean;
  unlockedAtISO: string | null;
  progress: number;
  progressPercent: number;
  progressLabel: string;
}

export type StoredUnlockedAchievements = Record<string, string>;

const ACHIEVEMENTS_STORAGE_KEY = 'bodyflow_achievements_v1';

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    id: 'first-workout',
    title: 'Первая тренировка',
    description: 'Завершите свой первый комплекс',
    icon: 'sparkles',
    accent: 'amber',
    target: 1,
    unitLabel: 'компл.',
  },
  {
    id: 'week-of-movement',
    title: 'Неделя движения',
    description: 'Занимайтесь 7 дней подряд',
    icon: 'flame',
    accent: 'orange',
    target: 7,
    unitLabel: 'дн.',
  },
  {
    id: 'early-bird',
    title: 'Ранняя пташка',
    description: 'Выполните комплекс до 9:00 утра',
    icon: 'sunrise',
    accent: 'amber',
    target: 1,
    unitLabel: 'раз',
  },
  {
    id: 'three-day-rhythm',
    title: 'Ритм пойман',
    description: 'Удерживайте серию 3 дня подряд',
    icon: 'zap',
    accent: 'emerald',
    target: 3,
    unitLabel: 'дн.',
  },
  {
    id: 'all-modes',
    title: 'Баланс тела',
    description: 'Попробуйте SOS, Растяжку и Фитнес',
    icon: 'compass',
    accent: 'blue',
    target: 3,
    unitLabel: 'реж.',
  },
  {
    id: 'evening-ritual',
    title: 'Вечерний ритуал',
    description: 'Позанимайтесь вечером после 20:00',
    icon: 'moon',
    accent: 'violet',
    target: 1,
    unitLabel: 'раз',
  },
  {
    id: 'five-workouts',
    title: 'Уверенный старт',
    description: 'Завершите 5 комплексов в сумме',
    icon: 'award',
    accent: 'teal',
    target: 5,
    unitLabel: 'компл.',
  },
  {
    id: 'hour-of-care',
    title: 'Час заботы',
    description: 'Наберите 60 минут практики всего',
    icon: 'trophy',
    accent: 'orange',
    target: 60,
    unitLabel: 'мин',
  },
];

function parseDayKeyToUtcDayNumber(dayKey: string): number | null {
  const parts = dayKey.split('-');
  if (parts.length !== 3) return null;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day)
  ) {
    return null;
  }
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

export function calculateBestStreakDays(records: SavedWorkoutRecord[]): number {
  if (records.length === 0) return 0;

  const uniqueDayNumbers = new Set<number>();
  for (const record of records) {
    let key = record.dayKey;
    if (!key) {
      const parsed = new Date(record.dateISO);
      if (Number.isNaN(parsed.getTime())) continue;
      key = getLocalDayKey(parsed);
    }
    const dayNum = parseDayKeyToUtcDayNumber(key);
    if (dayNum !== null) {
      uniqueDayNumbers.add(dayNum);
    }
  }

  if (uniqueDayNumbers.size === 0) return 0;

  const sorted = Array.from(uniqueDayNumbers).sort((a, b) => a - b);
  let best = 1;
  let current = 1;

  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i] === sorted[i - 1] + 1) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }

  return best;
}

export function loadStoredUnlockedAchievements(): StoredUnlockedAchievements {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const result: StoredUnlockedAchievements = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof key === 'string' && typeof value === 'string') {
        result[key] = value;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveStoredUnlockedAchievements(
  unlockedMap: StoredUnlockedAchievements
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      ACHIEVEMENTS_STORAGE_KEY,
      JSON.stringify(unlockedMap)
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

interface WorkoutMetrics {
  totalWorkouts: number;
  bestStreak: number;
  hasEarlyWorkout: boolean;
  hasEveningWorkout: boolean;
  uniqueModesCount: number;
  totalMinutes: number;
}

function computeMetrics(records: SavedWorkoutRecord[]): WorkoutMetrics {
  const uniqueModes = new Set<string>();
  let hasEarlyWorkout = false;
  let hasEveningWorkout = false;
  let totalMinutes = 0;

  for (const record of records) {
    uniqueModes.add(record.mode);
    totalMinutes += Math.max(0, record.durationMinutes || 0);

    const parsedDate = new Date(record.dateISO);
    if (!Number.isNaN(parsedDate.getTime())) {
      const hour = parsedDate.getHours();
      if (hour < 9) {
        hasEarlyWorkout = true;
      }
      if (hour >= 20) {
        hasEveningWorkout = true;
      }
    }
  }

  return {
    totalWorkouts: records.length,
    bestStreak: calculateBestStreakDays(records),
    hasEarlyWorkout,
    hasEveningWorkout,
    uniqueModesCount: uniqueModes.size,
    totalMinutes,
  };
}

function getProgressForAchievement(
  id: string,
  metrics: WorkoutMetrics
): number {
  switch (id) {
    case 'first-workout':
      return metrics.totalWorkouts;
    case 'week-of-movement':
      return metrics.bestStreak;
    case 'early-bird':
      return metrics.hasEarlyWorkout ? 1 : 0;
    case 'three-day-rhythm':
      return metrics.bestStreak;
    case 'all-modes':
      return metrics.uniqueModesCount;
    case 'evening-ritual':
      return metrics.hasEveningWorkout ? 1 : 0;
    case 'five-workouts':
      return metrics.totalWorkouts;
    case 'hour-of-care':
      return metrics.totalMinutes;
    default:
      return 0;
  }
}

export function evaluateAchievements(
  records: SavedWorkoutRecord[],
  storedUnlocked: StoredUnlockedAchievements
): AchievementStatus[] {
  const metrics = computeMetrics(records);

  return ACHIEVEMENT_DEFINITIONS.map((def) => {
    const rawProgress = getProgressForAchievement(def.id, metrics);
    const storedDate = storedUnlocked[def.id] ?? null;
    const isConditionMet = rawProgress >= def.target;
    const unlocked = isConditionMet || Boolean(storedDate);
    const clampedProgress = unlocked
      ? def.target
      : Math.min(rawProgress, def.target);
    const progressPercent = Math.round((clampedProgress / def.target) * 100);

    const progressLabel =
      def.target === 1
        ? unlocked
          ? 'Выполнено'
          : '0 / 1'
        : `${clampedProgress} / ${def.target} ${def.unitLabel}`;

    return {
      ...def,
      unlocked,
      unlockedAtISO: storedDate,
      progress: clampedProgress,
      progressPercent,
      progressLabel,
    };
  });
}

export function syncUnlockedAchievements(
  records: SavedWorkoutRecord[],
  previousUnlocked: StoredUnlockedAchievements,
  nowISO = new Date().toISOString()
): {
  nextUnlocked: StoredUnlockedAchievements;
  newlyUnlockedIds: string[];
} {
  const metrics = computeMetrics(records);
  const nextUnlocked: StoredUnlockedAchievements = { ...previousUnlocked };
  const newlyUnlockedIds: string[] = [];

  for (const def of ACHIEVEMENT_DEFINITIONS) {
    if (nextUnlocked[def.id]) continue;
    const progress = getProgressForAchievement(def.id, metrics);
    if (progress >= def.target) {
      nextUnlocked[def.id] = nowISO;
      newlyUnlockedIds.push(def.id);
    }
  }

  return { nextUnlocked, newlyUnlockedIds };
}

export function formatAchievementUnlockDate(dateISO: string | null): string {
  if (!dateISO) return 'Получено';
  const date = new Date(dateISO);
  if (Number.isNaN(date.getTime())) return 'Получено';
  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  });
}
