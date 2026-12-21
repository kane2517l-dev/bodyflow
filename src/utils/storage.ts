import {
  ALL_ZONES,
  BodySide,
  EnergyLevel,
  EquipmentId,
  QUICK_SCENARIOS,
  WorkoutMode,
} from '../types/workout';

export type FeelingRating = 'much_better' | 'slightly_better' | 'no_change';

export interface FeelingOption {
  id: FeelingRating;
  emoji: string;
  label: string;
}

export const FEELING_OPTIONS: FeelingOption[] = [
  {
    id: 'much_better',
    emoji: '😌',
    label: 'Заметно легче',
  },
  {
    id: 'slightly_better',
    emoji: '🙂',
    label: 'Немного лучше',
  },
  {
    id: 'no_change',
    emoji: '😐',
    label: 'Без изменений',
  },
];

export interface SavedWorkoutRecord {
  id: string;
  dateISO: string;
  dayKey: string;
  title: string;
  zoneId?: string;
  zoneIds?: string[];
  zoneName: string;
  mode: WorkoutMode;
  durationMinutes: number;
  exerciseCount: number;
  feeling: FeelingRating | null;
}

const STORAGE_KEY = 'bodyflow_workout_history_v1';

export function getLocalDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function loadWorkoutHistory(): SavedWorkoutRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedWorkoutRecord =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.dateISO === 'string' &&
        typeof item.zoneName === 'string' &&
        typeof item.mode === 'string' &&
        typeof item.durationMinutes === 'number' &&
        (item.feeling === null || typeof item.feeling === 'string')
    );
  } catch {
    return [];
  }
}

export function saveWorkoutHistory(records: SavedWorkoutRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function calculateStreakDays(records: SavedWorkoutRecord[]): number {
  if (records.length === 0) return 0;

  const uniqueDays = new Set<string>();
  for (const record of records) {
    if (record.dayKey) {
      uniqueDays.add(record.dayKey);
    } else {
      const parsedDate = new Date(record.dateISO);
      if (!Number.isNaN(parsedDate.getTime())) {
        uniqueDays.add(getLocalDayKey(parsedDate));
      }
    }
  }

  const today = new Date();
  const todayKey = getLocalDayKey(today);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDayKey(yesterday);

  let cursor: Date;
  if (uniqueDays.has(todayKey)) {
    cursor = new Date(today);
  } else if (uniqueDays.has(yesterdayKey)) {
    cursor = new Date(yesterday);
  } else {
    return 0;
  }

  let streak = 0;
  while (uniqueDays.has(getLocalDayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function formatHistoryDate(dateISO: string): string {
  const date = new Date(dateISO);
  if (Number.isNaN(date.getTime())) return '';

  const timeStr = date.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const today = new Date();
  const todayKey = getLocalDayKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDayKey(yesterday);
  const targetKey = getLocalDayKey(date);

  if (targetKey === todayKey) {
    return `Сегодня, ${timeStr}`;
  }
  if (targetKey === yesterdayKey) {
    return `Вчера, ${timeStr}`;
  }

  const datePart = date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  });
  return `${datePart}, ${timeStr}`;
}

export function pluralizeDays(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'день';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'дня';
  return 'дней';
}

export function getFeelingOption(feeling: FeelingRating): FeelingOption {
  return (
    FEELING_OPTIONS.find((item) => item.id === feeling) ?? FEELING_OPTIONS[1]
  );
}

export interface WeeklyActivityDay {
  dayKey: string;
  shortLabel: string;
  fullLabel: string;
  minutes: number;
  sessions: number;
  isToday: boolean;
}

const WEEKDAY_SHORT_RU = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] as const;

export function buildWeeklyActivityData(
  records: SavedWorkoutRecord[],
  pendingTodayMinutes = 0
): WeeklyActivityDay[] {
  const minutesByDay = new Map<string, number>();
  const sessionsByDay = new Map<string, number>();

  for (const record of records) {
    let key = record.dayKey;
    if (!key) {
      const parsed = new Date(record.dateISO);
      if (Number.isNaN(parsed.getTime())) continue;
      key = getLocalDayKey(parsed);
    }
    minutesByDay.set(key, (minutesByDay.get(key) ?? 0) + record.durationMinutes);
    sessionsByDay.set(key, (sessionsByDay.get(key) ?? 0) + 1);
  }

  const today = new Date();
  const days: WeeklyActivityDay[] = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const cursor = new Date(today);
    cursor.setDate(today.getDate() - offset);
    const dayKey = getLocalDayKey(cursor);
    const isToday = offset === 0;

    let minutes = minutesByDay.get(dayKey) ?? 0;
    let sessions = sessionsByDay.get(dayKey) ?? 0;

    if (isToday && pendingTodayMinutes > 0) {
      minutes += pendingTodayMinutes;
      sessions += 1;
    }

    const fullLabel =
      offset === 0
        ? 'Сегодня'
        : offset === 1
          ? 'Вчера'
          : cursor.toLocaleDateString('ru-RU', {
              day: 'numeric',
              month: 'short',
            });

    days.push({
      dayKey,
      shortLabel: WEEKDAY_SHORT_RU[cursor.getDay()],
      fullLabel,
      minutes,
      sessions,
      isToday,
    });
  }

  return days;
}

export interface WorkoutWeekGroup {
  weekKey: string;
  label: string;
  totalMinutes: number;
  records: SavedWorkoutRecord[];
}

function getStartOfLocalWeek(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = start.getDay();
  const diffToMonday = day === 0 ? 6 : day - 1;
  start.setDate(start.getDate() - diffToMonday);
  return start;
}

function formatWeekRangeLabel(weekStart: Date, referenceYear: number): string {
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);

  const sameMonth =
    weekStart.getMonth() === weekEnd.getMonth() &&
    weekStart.getFullYear() === weekEnd.getFullYear();

  const includeYear =
    weekStart.getFullYear() !== referenceYear ||
    weekEnd.getFullYear() !== referenceYear;

  if (sameMonth) {
    const monthStr = weekEnd.toLocaleDateString('ru-RU', { month: 'short' });
    const yearSuffix = includeYear ? ` ${weekEnd.getFullYear()}` : '';
    return `${weekStart.getDate()}–${weekEnd.getDate()} ${monthStr}${yearSuffix}`;
  }

  const startStr = weekStart.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  });
  const endStr = weekEnd.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  });
  const yearSuffix = includeYear ? ` ${weekEnd.getFullYear()}` : '';
  return `${startStr} — ${endStr}${yearSuffix}`;
}

export function groupWorkoutsByWeek(
  records: SavedWorkoutRecord[]
): WorkoutWeekGroup[] {
  if (records.length === 0) return [];

  const now = new Date();
  const currentWeekStart = getStartOfLocalWeek(now);
  const currentWeekKey = getLocalDayKey(currentWeekStart);

  const lastWeekStart = new Date(currentWeekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);
  const lastWeekKey = getLocalDayKey(lastWeekStart);

  const sorted = [...records].sort((a, b) => {
    const ta = new Date(a.dateISO).getTime();
    const tb = new Date(b.dateISO).getTime();
    return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
  });

  const groupMap = new Map<string, WorkoutWeekGroup>();
  const groupOrder: string[] = [];

  for (const record of sorted) {
    let recordDate = new Date(record.dateISO);
    if (Number.isNaN(recordDate.getTime()) && record.dayKey) {
      const [y, m, d] = record.dayKey.split('-').map(Number);
      recordDate = new Date(y, (m || 1) - 1, d || 1);
    }
    if (Number.isNaN(recordDate.getTime())) {
      recordDate = now;
    }

    const weekStart = getStartOfLocalWeek(recordDate);
    const weekKey = getLocalDayKey(weekStart);

    let group = groupMap.get(weekKey);
    if (!group) {
      let label: string;
      if (weekKey === currentWeekKey) {
        label = 'Эта неделя';
      } else if (weekKey === lastWeekKey) {
        label = 'Прошлая неделя';
      } else {
        label = formatWeekRangeLabel(weekStart, now.getFullYear());
      }

      group = {
        weekKey,
        label,
        totalMinutes: 0,
        records: [],
      };
      groupMap.set(weekKey, group);
      groupOrder.push(weekKey);
    }

    group.records.push(record);
    group.totalMinutes += record.durationMinutes;
  }

  return groupOrder
    .sort((a, b) => (a < b ? 1 : a > b ? -1 : 0))
    .map((key) => groupMap.get(key)!);
}

export interface FavoriteWorkout {
  id: string;
  title: string;
  zoneId: string;
  zoneIds?: string[];
  zoneName: string;
  mode: WorkoutMode;
  side: BodySide;
  energyLevel: EnergyLevel;
  equipment: EquipmentId;
  durationMinutes: number;
  exerciseIds: string[];
  exerciseTargetZoneIds?: string[];
  createdAtISO: string;
}

const FAVORITES_STORAGE_KEY = 'bodyflow_favorites';

export function getFavoriteModeLabel(mode: WorkoutMode): string {
  if (mode === 'sos') return 'Снять зажим';
  if (mode === 'stretch') return 'Растяжка';
  return 'Фитнес';
}

export function buildFavoriteTitle(baseTitle: string, mode: WorkoutMode): string {
  return `${baseTitle} · ${getFavoriteModeLabel(mode)}`;
}

export function loadFavoriteWorkouts(): FavoriteWorkout[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is FavoriteWorkout =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.title === 'string' &&
          (item.mode === 'sos' ||
            item.mode === 'stretch' ||
            item.mode === 'fitness') &&
          Array.isArray(item.exerciseIds) &&
          item.exerciseIds.length > 0 &&
          item.exerciseIds.every((exId: unknown) => typeof exId === 'string')
      )
      .map((item) => ({
        ...item,
        zoneId: typeof item.zoneId === 'string' ? item.zoneId : 'lower-back',
        zoneIds: Array.isArray(item.zoneIds) ? item.zoneIds.filter((id: unknown): id is string => typeof id === 'string' && ALL_ZONES.some(zone => zone.id === id)) : undefined,
        exerciseTargetZoneIds: Array.isArray(item.exerciseTargetZoneIds) && item.exerciseTargetZoneIds.every((id: unknown) => typeof id === 'string') ? item.exerciseTargetZoneIds : undefined,
        zoneName:
          typeof item.zoneName === 'string'
            ? item.zoneName
            : item.title.split(' · ')[0] || 'Комплекс',
        side: item.side === 'back' ? 'back' : 'front',
        energyLevel:
          item.energyLevel === 'gentle' || item.energyLevel === 'energetic'
            ? item.energyLevel
            : item.mode === 'sos'
              ? 'gentle'
              : 'energetic',
        equipment:
          item.equipment === 'bands' || item.equipment === 'dumbbells'
            ? item.equipment
            : 'bodyweight',
        durationMinutes:
          typeof item.durationMinutes === 'number' && item.durationMinutes > 0
            ? item.durationMinutes
            : 10,
        createdAtISO:
          typeof item.createdAtISO === 'string'
            ? item.createdAtISO
            : new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

export function saveFavoriteWorkouts(favorites: FavoriteWorkout[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify(favorites)
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function findMatchingFavorite(
  favorites: FavoriteWorkout[],
  target: {
    mode: WorkoutMode;
    energyLevel: EnergyLevel;
    exerciseIds: string[];
  }
): FavoriteWorkout | undefined {
  return favorites.find(
    (fav) =>
      fav.mode === target.mode &&
      fav.energyLevel === target.energyLevel &&
      fav.exerciseIds.length === target.exerciseIds.length &&
      fav.exerciseIds.every((id, idx) => id === target.exerciseIds[idx])
  );
}

const ZONE_WORKOUT_COUNTS_KEY = 'bodyflow_zone_workouts_v1';

export function getCanonicalZoneCountKey(zoneId: string): string {
  const normalized = zoneId.trim().toLowerCase();
  if (normalized === 'neck-front' || normalized === 'neck-back') {
    return 'neck';
  }
  return normalized;
}

function resolveZoneCountKeyFromRecord(record: SavedWorkoutRecord): string | null {
  if (record.zoneId && record.zoneId.trim()) {
    return getCanonicalZoneCountKey(record.zoneId);
  }

  const normalizedName = record.zoneName.trim().toLowerCase();
  if (!normalizedName) return null;

  const matchedZone = ALL_ZONES.find(
    (zone) => zone.name.trim().toLowerCase() === normalizedName
  );
  if (matchedZone) {
    return getCanonicalZoneCountKey(matchedZone.id);
  }

  const matchedScenario = QUICK_SCENARIOS.find(
    (scenario) =>
      scenario.zoneLabel.trim().toLowerCase() === normalizedName ||
      scenario.title.trim().toLowerCase() === normalizedName
  );
  if (matchedScenario) {
    return getCanonicalZoneCountKey(matchedScenario.zoneId);
  }

  if (normalizedName.includes('шея')) return 'neck';
  if (normalizedName.includes('поясниц')) return 'lower-back';
  if (normalizedName.includes('верх спины') || normalizedName.includes('грудн')) {
    return 'upper-back';
  }
  if (normalizedName.includes('плеч')) return 'shoulders';

  return null;
}

function countZonesFromHistory(
  history: SavedWorkoutRecord[]
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const record of history) {
    const keys = Array.isArray(record.zoneIds) && record.zoneIds.length
      ? [...new Set(record.zoneIds.filter(id => typeof id === 'string').map(getCanonicalZoneCountKey))]
      : [resolveZoneCountKeyFromRecord(record)];
    for (const key of keys) if (key) counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export function saveZoneWorkoutCounts(counts: Record<string, number>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ZONE_WORKOUT_COUNTS_KEY, JSON.stringify(counts));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function loadZoneWorkoutCounts(
  history: SavedWorkoutRecord[]
): Record<string, number> {
  const historyCounts = countZonesFromHistory(history);
  if (typeof window === 'undefined') return historyCounts;

  try {
    const raw = window.localStorage.getItem(ZONE_WORKOUT_COUNTS_KEY);
    if (!raw) {
      if (Object.keys(historyCounts).length > 0) {
        saveZoneWorkoutCounts(historyCounts);
      }
      return historyCounts;
    }

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return historyCounts;
    }

    const merged: Record<string, number> = { ...historyCounts };
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        const canonicalKey = getCanonicalZoneCountKey(key);
        merged[canonicalKey] = Math.max(
          merged[canonicalKey] ?? 0,
          Math.floor(value)
        );
      }
    }
    return merged;
  } catch {
    return historyCounts;
  }
}

export function incrementZoneWorkoutCount(
  prevCounts: Record<string, number>,
  zoneId: string
): Record<string, number> {
  const key = getCanonicalZoneCountKey(zoneId);
  if (!key) return prevCounts;
  return {
    ...prevCounts,
    [key]: (prevCounts[key] ?? 0) + 1,
  };
}

export function getZoneWorkoutCount(
  counts: Record<string, number>,
  zoneId: string
): number {
  return counts[getCanonicalZoneCountKey(zoneId)] ?? 0;
}


