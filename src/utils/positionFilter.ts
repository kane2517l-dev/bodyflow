import { BodyPosition, Exercise } from '../data/exercises';

export const POSITIONS: BodyPosition[] = ['seated', 'standing', 'lying'];
const KEY = 'bodyflow_position_filter';

export function normalizePositions(value: unknown): BodyPosition[] {
  if (!Array.isArray(value)) return [];
  const selected = POSITIONS.filter(position => value.includes(position));
  return selected.length === POSITIONS.length ? [] : selected;
}
export function togglePosition(current: BodyPosition[], position: BodyPosition | null): BodyPosition[] {
  if (!position) return [];
  return normalizePositions(current.includes(position) ? current.filter(item => item !== position) : [...current, position]);
}
export function matchesPosition(exercise: Exercise, positions: BodyPosition[]): boolean {
  return positions.length === 0 || exercise.positions.some(position => positions.includes(position));
}
export function loadPositionFilter(): BodyPosition[] {
  try { return normalizePositions(JSON.parse(window.localStorage.getItem(KEY) ?? '[]')); }
  catch { return []; }
}
export function savePositionFilter(positions: BodyPosition[]): void {
  try { window.localStorage.setItem(KEY, JSON.stringify(normalizePositions(positions))); }
  catch { /* Filtering still works if storage is unavailable. */ }
}
