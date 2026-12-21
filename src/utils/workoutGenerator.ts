import { matchesPosition } from './positionFilter';
import { EXERCISES, Exercise, ExerciseEquipment, BodyPosition } from '../data/exercises';
import {
  ALL_ZONES,
  BodySide,
  BodyZone,
  EnergyLevel,
  EquipmentId,
  QuickScenario,
  WorkoutMode,
  getDefaultEnergyLevel,
} from '../types/workout';
import { FavoriteWorkout } from './storage';

export interface GeneratedExerciseItem {
  exercise: Exercise;
  isAdjacentSupport: boolean;
  targetZoneId?: string;
}

export interface GeneratedWorkout {
  id: string;
  title: string;
  zoneId: string;
  zoneIds?: string[];
  zoneName: string;
  mode: WorkoutMode;
  side: BodySide;
  durationMinutes: number;
  energyLevel: EnergyLevel;
  equipment: EquipmentId;
  isScenario: boolean;
  items: GeneratedExerciseItem[];
  estimatedTotalSec: number;
  targetCount?: number;
}

/**
 * Maps UI BodyMap zone IDs (neck-front, neck-back, upper-back, lower-back)
 * to the canonical exercise dataset zone keys (neck, upper_back, lower_back).
 */
export function normalizeExerciseZone(zoneId: string): string {
  switch (zoneId) {
    case 'neck-front':
    case 'neck-back':
      return 'neck';
    case 'upper-back':
      return 'upper_back';
    case 'lower-back':
      return 'lower_back';
    default:
      return zoneId;
  }
}

export const ADJACENT_ZONES: Record<string, string[]> = {
  neck: ['shoulders', 'upper_back'],
  shoulders: ['neck', 'chest', 'upper_back'],
  chest: ['shoulders', 'abs'],
  upper_back: ['neck', 'shoulders', 'lower_back'],
  abs: ['chest', 'hips', 'lower_back'],
  lower_back: ['upper_back', 'hips', 'glutes', 'abs'],
  hips: ['quads', 'glutes', 'lower_back', 'abs'],
  glutes: ['hips', 'lower_back', 'hamstrings'],
  quads: ['hips', 'knees'],
  hamstrings: ['glutes', 'calves', 'hips'],
  knees: ['quads', 'calves', 'feet'],
  calves: ['knees', 'feet', 'hamstrings'],
  feet: ['knees', 'calves'],
};

/** Return the real map zone represented by a support exercise, including its side. */
export function getSupportZone(workout: GeneratedWorkout, exercise: Exercise): BodyZone | null {
  if (workout.zoneId === 'full-body') return null;
  const targetZoneId = workout.items.find(item => item.exercise.id === exercise.id)?.targetZoneId ?? workout.zoneId;
  const primary = normalizeExerciseZone(targetZoneId);
  if (exercise.zone.includes(primary)) return null;
  const adjacent = (ADJACENT_ZONES[primary] ?? []).find(zone => exercise.zone.includes(zone));
  if (!adjacent) return null;
  const matches = ALL_ZONES.filter(zone => normalizeExerciseZone(zone.id) === adjacent);
  const side = ALL_ZONES.find(zone => zone.id === targetZoneId)?.side ?? workout.side;
  return matches.find(zone => zone.side === side) ?? matches[0] ?? null;
}


export function mapEquipmentToExercise(
  mode: WorkoutMode,
  equipment: EquipmentId
): ExerciseEquipment {
  if (mode !== 'fitness') {
    return 'none';
  }
  if (equipment === 'bands') return 'bands';
  if (equipment === 'dumbbells') return 'dumbbells';
  return 'none';
}

export function getTargetExerciseCount(durationMinutes: number): number {
  if (durationMinutes <= 5) return 4;
  if (durationMinutes <= 8) return 5;
  if (durationMinutes <= 12) return 6;
  return 8;
}

function rotateArray<T>(list: T[], seed: number): T[] {
  if (list.length <= 1 || seed === 0) return [...list];
  const offset = ((seed % list.length) + list.length) % list.length;
  return [...list.slice(offset), ...list.slice(0, offset)];
}

function reduceRepsSetsByOne(reps: string | null): string | null {
  if (!reps) return reps;
  return reps.replace(/^(\d+)(\s*[xх×])/i, (_, setsStr: string, sep: string) => {
    const sets = Number.parseInt(setsStr, 10);
    const reduced = Math.max(1, sets - 1);
    return `${reduced}${sep}`;
  });
}

export function applyEnergyLevelToExercise(
  exercise: Exercise,
  mode: WorkoutMode,
  energyLevel: EnergyLevel
): Exercise {
  if (mode === 'fitness') {
    if (energyLevel === 'gentle') {
      return {
        ...exercise,
        reps: reduceRepsSetsByOne(exercise.reps),
        restSec: 60,
      };
    }
    return { ...exercise };
  }

  // SOS & Stretch modes
  if (energyLevel === 'gentle') {
    return {
      ...exercise,
      durationSec: 30,
      restSec: 20,
    };
  }

  return {
    ...exercise,
    durationSec: exercise.durationSec,
    restSec: Math.min(15, Math.max(10, exercise.restSec)),
  };
}

export interface GenerateWorkoutParams {
  zoneId: string;
  mode: WorkoutMode;
  side: BodySide;
  durationMinutes: number;
  energyLevel?: EnergyLevel;
  equipment: EquipmentId;
  scenario?: QuickScenario | null;
  variationSeed?: number;
}

export function getScenarioEstimatedMinutes(scenario: QuickScenario): number {
  if (!scenario.fixedExerciseIds || scenario.fixedExerciseIds.length === 0) {
    return scenario.durationMinutes;
  }

  const exerciseById = new Map(EXERCISES.map((ex) => [ex.id, ex]));
  const defaultEnergy = getDefaultEnergyLevel(scenario.mode);
  const resolved = scenario.fixedExerciseIds
    .map((id) => exerciseById.get(id))
    .filter((ex): ex is Exercise => Boolean(ex))
    .map((ex) => applyEnergyLevelToExercise(ex, scenario.mode, defaultEnergy));

  if (resolved.length === 0) {
    return scenario.durationMinutes;
  }

  const totalSec = resolved.reduce(
    (sum, ex, idx) =>
      sum + ex.durationSec + (idx < resolved.length - 1 ? ex.restSec : 0),
    0
  );

  return Math.max(1, Math.round(totalSec / 60));
}

export function generateWorkout({
  zoneId,
  mode,
  side,
  durationMinutes,
  energyLevel,
  equipment,
  scenario = null,
  variationSeed = 0,
}: GenerateWorkoutParams): GeneratedWorkout {
  const resolvedEnergyLevel = energyLevel ?? getDefaultEnergyLevel(mode);
  const targetCount = getTargetExerciseCount(durationMinutes);
  const desiredEquipment = mapEquipmentToExercise(mode, equipment);
  const canonicalZone = normalizeExerciseZone(zoneId);
  const adjacentZoneIds = ADJACENT_ZONES[canonicalZone] ?? [];

  const modePool = EXERCISES.filter((ex) => ex.mode === mode);
  const selectedIds = new Set<string>();
  const items: GeneratedExerciseItem[] = [];

  // Curated fixed-order scenarios (e.g. flagship Full-Body Morning Warm-Up)
  if (scenario?.fixedExerciseIds && scenario.fixedExerciseIds.length > 0) {
    const exerciseById = new Map(EXERCISES.map((ex) => [ex.id, ex]));
    for (const exerciseId of scenario.fixedExerciseIds) {
      const baseExercise = exerciseById.get(exerciseId);
      if (!baseExercise || selectedIds.has(baseExercise.id)) continue;
      selectedIds.add(baseExercise.id);
      items.push({
        exercise: applyEnergyLevelToExercise(
          baseExercise,
          mode,
          resolvedEnergyLevel
        ),
        isAdjacentSupport: false,
      });
    }

    const estimatedTotalSec = items.reduce(
      (sum, item, idx) =>
        sum +
        item.exercise.durationSec +
        (idx < items.length - 1 ? item.exercise.restSec : 0),
      0
    );
    const computedMinutes = Math.max(1, Math.round(estimatedTotalSec / 60));

    return {
      id: `${mode}-${scenario.id}-${computedMinutes}-${resolvedEnergyLevel}-${variationSeed}`,
      title: scenario.title,
      zoneId: scenario.zoneId,
      zoneName: scenario.zoneLabel,
      mode,
      side,
      durationMinutes: computedMinutes,
      energyLevel: resolvedEnergyLevel,
      equipment,
      isScenario: true,
      items,
      estimatedTotalSec,
    };
  }

  const addCandidates = (
    candidates: Exercise[],
    isAdjacentSupport: boolean
  ) => {
    const ordered = rotateArray(candidates, variationSeed);
    for (const exercise of ordered) {
      if (items.length >= targetCount) break;
      if (selectedIds.has(exercise.id)) continue;
      selectedIds.add(exercise.id);
      items.push({
        exercise: applyEnergyLevelToExercise(
          exercise,
          mode,
          resolvedEnergyLevel
        ),
        isAdjacentSupport,
      });
    }
  };

  // Tier 1: Exact zone + exact mode + exact equipment
  addCandidates(
    modePool.filter(
      (ex) =>
        ex.zone.includes(canonicalZone) && ex.equipment === desiredEquipment
    ),
    false
  );

  // Tier 2 (Fitness with bands/dumbbells): Exact zone + bodyweight fallback
  if (items.length < targetCount && desiredEquipment !== 'none') {
    addCandidates(
      modePool.filter(
        (ex) => ex.zone.includes(canonicalZone) && ex.equipment === 'none'
      ),
      false
    );
  }

  // Tier 3: Adjacent zones in anatomical order + exact equipment
  for (const adjZone of adjacentZoneIds) {
    if (items.length >= targetCount) break;
    addCandidates(
      modePool.filter(
        (ex) => ex.zone.includes(adjZone) && ex.equipment === desiredEquipment
      ),
      true
    );
  }

  // Tier 4: Adjacent zones + bodyweight fallback
  if (items.length < targetCount && desiredEquipment !== 'none') {
    for (const adjZone of adjacentZoneIds) {
      if (items.length >= targetCount) break;
      addCandidates(
        modePool.filter(
          (ex) => ex.zone.includes(adjZone) && ex.equipment === 'none'
        ),
        true
      );
    }
  }

  // Tier 5: Any remaining exercises in the same mode with compatible equipment
  if (items.length < targetCount) {
    addCandidates(
      modePool.filter(
        (ex) => ex.equipment === desiredEquipment || ex.equipment === 'none'
      ),
      true
    );
  }

  const matchedZone = ALL_ZONES.find((z) => z.id === zoneId);
  const zoneName = matchedZone?.name ?? scenario?.zoneLabel ?? 'Выбранная зона';
  const title = scenario ? scenario.title : zoneName;

  const estimatedTotalSec = items.reduce(
    (sum, item, idx) =>
      sum +
      item.exercise.durationSec +
      (idx < items.length - 1 ? item.exercise.restSec : 0),
    0
  );

  return selectZoneWorkout({
    id: `${mode}-${zoneId}-${durationMinutes}-${resolvedEnergyLevel}-${variationSeed}`,
    title,
    zoneId,
    zoneName,
    mode,
    side,
    durationMinutes,
    energyLevel: resolvedEnergyLevel,
    equipment,
    isScenario: Boolean(scenario),
    items,
    estimatedTotalSec,
    targetCount,
  }, [], [], () => 0.5);
}

export function replaceExerciseAtIndex(
  workout: GeneratedWorkout,
  index: number,
  previouslySeenIds: string[] = [],
  positions: BodyPosition[] = []
): GeneratedWorkout | null {
  if (index < 0 || index >= workout.items.length) return null;

  const currentIds = new Set(workout.items.map((item) => item.exercise.id));
  const seenSet = new Set(previouslySeenIds);
  const desiredEquipment = mapEquipmentToExercise(
    workout.mode,
    workout.equipment
  );
  const canonicalZone =
    workout.zoneId === 'full-body'
      ? workout.items[index]?.exercise.zone[0] ?? 'neck'
      : normalizeExerciseZone(workout.items[index]?.targetZoneId ?? workout.zoneId);
  const adjacentZoneIds = ADJACENT_ZONES[canonicalZone] ?? [];
  const modePool =
    workout.zoneId === 'full-body'
      ? EXERCISES.filter((ex) => ex.mode === 'stretch' || ex.mode === 'sos')
      : EXERCISES.filter((ex) => ex.mode === workout.mode);

  const pickCandidate = (
    predicate: (ex: Exercise) => boolean,
    preferUnseen: boolean
  ): Exercise | undefined => {
    return modePool.find((ex) => {
      if (currentIds.has(ex.id) || !matchesPosition(ex, positions)) return false;
      if (workout.zoneId !== 'full-body' && !ex.zone.includes(canonicalZone) && !adjacentZoneIds.some(zone => ex.zone.includes(zone))) return false;
      if (workout.zoneId !== 'full-body' && workout.items[index].exercise.zone.includes(canonicalZone) && !ex.zone.includes(canonicalZone)) return false;
      if (ex.equipment !== desiredEquipment && ex.equipment !== 'none') return false;
      if (preferUnseen && seenSet.has(ex.id)) return false;
      return predicate(ex);
    });
  };

  const searchTiers = (preferUnseen: boolean): GeneratedExerciseItem | null => {
    // Tier 1: Exact zone + exact equipment
    const t1 = pickCandidate(
      (ex) =>
        ex.zone.includes(canonicalZone) && ex.equipment === desiredEquipment,
      preferUnseen
    );
    if (t1) return { exercise: t1, isAdjacentSupport: false };

    // Tier 2: Exact zone + bodyweight fallback
    if (desiredEquipment !== 'none') {
      const t2 = pickCandidate(
        (ex) => ex.zone.includes(canonicalZone) && ex.equipment === 'none',
        preferUnseen
      );
      if (t2) return { exercise: t2, isAdjacentSupport: false };
    }

    // Tier 3: Adjacent zones + exact equipment
    for (const adjZone of adjacentZoneIds) {
      const t3 = pickCandidate(
        (ex) => ex.zone.includes(adjZone) && ex.equipment === desiredEquipment,
        preferUnseen
      );
      if (t3) return { exercise: t3, isAdjacentSupport: true };
    }

    // Tier 4: Adjacent zones + bodyweight fallback
    if (desiredEquipment !== 'none') {
      for (const adjZone of adjacentZoneIds) {
        const t4 = pickCandidate(
          (ex) => ex.zone.includes(adjZone) && ex.equipment === 'none',
          preferUnseen
        );
        if (t4) return { exercise: t4, isAdjacentSupport: true };
      }
    }

    // Tier 5: Any unused exercise in the same mode with compatible equipment
    if (workout.zoneId !== 'full-body') return null;
    const t5 = pickCandidate(
      (ex) => ex.equipment === desiredEquipment || ex.equipment === 'none',
      preferUnseen
    );
    if (t5) return { exercise: t5, isAdjacentSupport: true };

    // Tier 6: Any unused exercise in the same mode
    const t6 = pickCandidate(() => true, preferUnseen);
    if (t6) return { exercise: t6, isAdjacentSupport: true };

    return null;
  };

  // Prefer an unseen candidate first; if exhausted, allow cycling through non-current candidates
  const primary = workout.zoneId !== 'full-body'
    ? pickCandidate(ex => ex.zone.includes(canonicalZone), true) ?? pickCandidate(ex => ex.zone.includes(canonicalZone), false)
    : undefined;
  const replacement = primary ? { exercise: primary, isAdjacentSupport: false } : searchTiers(true) ?? searchTiers(false);
  if (!replacement) return null;

  const adjustedReplacement: GeneratedExerciseItem = {
    ...replacement,
    targetZoneId: workout.items[index].targetZoneId,
    exercise: applyEnergyLevelToExercise(
      replacement.exercise,
      workout.mode,
      workout.energyLevel
    ),
  };

  const nextItems = workout.items.map((item, idx) =>
    idx === index ? adjustedReplacement : item
  );

  const estimatedTotalSec = nextItems.reduce(
    (sum, item, idx) =>
      sum +
      item.exercise.durationSec +
      (idx < nextItems.length - 1 ? item.exercise.restSec : 0),
    0
  );

  return {
    ...workout,
    items: nextItems,
    estimatedTotalSec,
  };
}

export function buildWorkoutFromFavorite(
  favorite: FavoriteWorkout
): GeneratedWorkout | null {
  const canonicalZone = normalizeExerciseZone(favorite.zoneId);
  const exerciseById = new Map(EXERCISES.map((ex) => [ex.id, ex]));

  const items: GeneratedExerciseItem[] = [];
  for (const [index, exerciseId] of favorite.exerciseIds.entries()) {
    const baseExercise = exerciseById.get(exerciseId);
    if (!baseExercise) continue;
    const adjusted = applyEnergyLevelToExercise(
      baseExercise,
      favorite.mode,
      favorite.energyLevel
    );
    const targetZoneId = favorite.exerciseTargetZoneIds?.[index];
    const target = targetZoneId && favorite.zoneIds?.includes(targetZoneId) ? targetZoneId : favorite.zoneIds?.find(id => baseExercise.zone.includes(normalizeExerciseZone(id))) ?? favorite.zoneId;
    items.push({
      exercise: adjusted,
      targetZoneId: favorite.zoneIds?.length ? target : undefined,
      isAdjacentSupport: !baseExercise.zone.includes(favorite.zoneIds?.length ? normalizeExerciseZone(target) : canonicalZone),
    });
  }

  if (items.length === 0) return null;

  const estimatedTotalSec = items.reduce(
    (sum, item, idx) =>
      sum +
      item.exercise.durationSec +
      (idx < items.length - 1 ? item.exercise.restSec : 0),
    0
  );

  const baseTitle =
    favorite.title.includes(' · ')
      ? favorite.title.split(' · ')[0]
      : favorite.zoneName;

  return {
    id: `fav-${favorite.id}`,
    title: baseTitle,
    zoneId: favorite.zoneId,
    zoneIds: favorite.zoneIds,
    zoneName: favorite.zoneName,
    mode: favorite.mode,
    side: favorite.side,
    durationMinutes: favorite.durationMinutes,
    energyLevel: favorite.energyLevel,
    equipment: favorite.equipment,
    isScenario: false,
    items,
    estimatedTotalSec,
  };
}


/** Rebuild each slot without changing the workout's settings or number of items. */
export function rebuildWorkout(workout: GeneratedWorkout, previousIds: string[] = [], random = Math.random): GeneratedWorkout {
  if ((workout.zoneIds?.length ?? 0) > 1) return selectMixedWorkout(workout, [], [...previousIds, ...workout.items.map(item => item.exercise.id)], random);
  if (workout.zoneId !== 'full-body') return selectZoneWorkout(workout, [], [...previousIds, ...workout.items.map(item => item.exercise.id)], random);
  const currentIds = new Set(workout.items.map(item => item.exercise.id));
  const previous = new Set(previousIds);
  const used = new Set<string>();
  const desiredEquipment = mapEquipmentToExercise(workout.mode, workout.equipment);
  const pool = [...EXERCISES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const items = workout.items.map(item => {
    // Curated full-body routines mix modes and body areas: keep each slot's role.
    const fullBody = workout.zoneId === 'full-body';
    const zone = fullBody ? item.exercise.zone[0] : normalizeExerciseZone(workout.zoneId);
    const slotMode = fullBody ? item.exercise.mode : workout.mode;
    const adjacent = ADJACENT_ZONES[zone] ?? [];
    const candidates = pool.filter(ex => ex.mode === slotMode &&
      (ex.equipment === desiredEquipment || ex.equipment === 'none') &&
      !used.has(ex.id) && !currentIds.has(ex.id));
    const rank = (ex: Exercise) => {
      const zoneRank = ex.zone.includes(zone) ? 0 : adjacent.some(z => ex.zone.includes(z)) ? 1 : 2;
      const equipmentRank = ex.equipment === desiredEquipment ? 0 : 1;
      return (previous.has(ex.id) ? 100 : 0) + zoneRank * 2 + equipmentRank;
    };
    candidates.sort((a, b) => rank(a) - rank(b));
    // Keeping this slot's old exercise is always safe if the compatible pool is exhausted.
    const exercise = candidates[0] ?? item.exercise;
    used.add(exercise.id);
    return {
      exercise: applyEnergyLevelToExercise(exercise, slotMode, workout.energyLevel),
      isAdjacentSupport: fullBody ? item.isAdjacentSupport : !exercise.zone.includes(zone),
    };
  });
  const estimatedTotalSec = items.reduce((sum, item, index) =>
    sum + item.exercise.durationSec + (index < items.length - 1 ? item.exercise.restSec : 0), 0);
  return { ...workout, items, estimatedTotalSec };
}

const RECENT_WORKOUT_PREFIX = 'bodyflow_recent_workout:';

export function loadRecentWorkoutIds(mode: WorkoutMode, context: string): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(`${RECENT_WORKOUT_PREFIX}${mode}:${context}`) ?? '[]');
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch { return []; }
}

export function saveRecentWorkoutIds(mode: WorkoutMode, context: string, ids: string[]): void {
  try { window.localStorage.setItem(`${RECENT_WORKOUT_PREFIX}${mode}:${context}`, JSON.stringify(ids)); }
  catch { /* Storage can be unavailable; rebuilding still works. */ }
}

/** Restrict to the requested zone (or the curated full-body routine's zones) and equipment. */
export function workoutForPositions(template: GeneratedWorkout, positions: BodyPosition[], avoidIds: string[] = [], random = Math.random): GeneratedWorkout {
  if ((template.zoneIds?.length ?? 0) > 1) return selectMixedWorkout(template, positions, avoidIds, random);
  if (template.zoneId !== 'full-body') return selectZoneWorkout(template, positions, avoidIds, random);
  if (!positions.length) return template;
  const equipment = mapEquipmentToExercise(template.mode, template.equipment);
  const avoid = new Set(avoidIds);
  // Match each original slot by its own area and mode, preserving top-to-bottom order.
  const candidates = template.items.map(({ exercise: slot }) => {
    const pool = EXERCISES.filter(ex => ex.mode === slot.mode && ex.zone.includes(slot.zone[0]) &&
      matchesPosition(ex, positions) && (ex.equipment === equipment || ex.equipment === 'none'));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.sort((a, b) => Number(avoid.has(a.id)) - Number(avoid.has(b.id)) || Number(b.id === slot.id) - Number(a.id === slot.id));
  });
  // Maximum matching avoids a flexible early slot consuming the only option for a later slot.
  const assigned = new Map<string, number>();
  const select = (slot: number, seen: Set<string>): boolean => {
    for (const ex of candidates[slot]) {
      if (seen.has(ex.id)) continue;
      seen.add(ex.id);
      const previous = assigned.get(ex.id);
      if (previous === undefined || select(previous, seen)) { assigned.set(ex.id, slot); return true; }
    }
    return false;
  };
  for (let slot = 0; slot < candidates.length; slot++) select(slot, new Set());
  const slots = new Map(Array.from(assigned, ([id, slot]) => [slot, id]));
  const items = template.items.flatMap((_, slot) => {
    const exercise = candidates[slot].find(ex => ex.id === slots.get(slot));
    return exercise ? [{ exercise: applyEnergyLevelToExercise(exercise, exercise.mode, template.energyLevel), isAdjacentSupport: false }] : [];
  });
  const estimatedTotalSec = items.reduce((sum, item, index) => sum + item.exercise.durationSec + (index < items.length - 1 ? item.exercise.restSec : 0), 0);
  return { ...template, items, estimatedTotalSec };
}

/** Select from the target first, then only known adjacent zones; never relax position/equipment. */
export function selectZoneWorkout(template: GeneratedWorkout, positions: BodyPosition[] = [], avoidIds: string[] = [], random = Math.random): GeneratedWorkout {
  const zone = normalizeExerciseZone(template.zoneId);
  const neighbors = ADJACENT_ZONES[zone] ?? [];
  const equipment = mapEquipmentToExercise(template.mode, template.equipment);
  const avoided = new Set(avoidIds);
  const pool = EXERCISES.filter(ex => ex.mode === template.mode && matchesPosition(ex, positions) && (ex.equipment === equipment || ex.equipment === 'none'));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const rank = (ex: Exercise) => ex.zone.includes(zone) ? 0 : 1 + neighbors.findIndex(z => ex.zone.includes(z));
  const candidates = pool.filter(ex => ex.zone.includes(zone) || neighbors.some(z => ex.zone.includes(z)));
  // Target-zone membership always beats novelty; then prefer unseen within each tier.
  candidates.sort((a, b) => {
    const ra = rank(a), rb = rank(b);
    return (ra === 0 ? 0 : 1) - (rb === 0 ? 0 : 1) ||
      Number(avoided.has(a.id)) - Number(avoided.has(b.id)) || ra - rb ||
      Number(a.equipment !== equipment) - Number(b.equipment !== equipment);
  });
  const items = candidates.slice(0, template.targetCount ?? template.items.length).map(exercise => ({
    exercise: applyEnergyLevelToExercise(exercise, template.mode, template.energyLevel),
    isAdjacentSupport: !exercise.zone.includes(zone),
  }));
  const estimatedTotalSec = items.reduce((sum, item, i) => sum + item.exercise.durationSec + (i < items.length - 1 ? item.exercise.restSec : 0), 0);
  return { ...template, items, estimatedTotalSec };
}

/** Stable ordering and round-robin quotas prevent a single area from consuming the mix. */
export function generateMixedWorkout(zones: BodyZone[], params: Omit<GenerateWorkoutParams, 'zoneId' | 'side' | 'scenario'>): GeneratedWorkout {
  const order = ['neck', 'shoulders', 'upper_back', 'chest', 'abs', 'lower_back', 'hips', 'glutes', 'quads', 'hamstrings', 'knees', 'calves', 'feet'];
  const unique = [...new Map(zones.map(zone => [zone.id, zone])).values()].sort((a, b) => order.indexOf(normalizeExerciseZone(a.id)) - order.indexOf(normalizeExerciseZone(b.id)) || a.id.localeCompare(b.id));
  if (!unique.length) throw new Error('At least one body zone is required');
  const base = generateWorkout({ ...params, zoneId: unique[0].id, side: unique[0].side });
  if (unique.length === 1) return base;
  const title = unique.map(z => `${z.name} (${z.side === 'front' ? 'спереди' : 'сзади'})`).join(' + ');
  return selectMixedWorkout({ ...base, id: `${params.mode}-mix-${unique.map(z => z.id).join('-')}`, zoneIds: unique.map(z => z.id), title, zoneName: title }, [], []);
}

export function selectMixedWorkout(template: GeneratedWorkout, positions: BodyPosition[] = [], avoidIds: string[] = [], random = Math.random): GeneratedWorkout {
  const zones = (template.zoneIds ?? []).map(id => ALL_ZONES.find(zone => zone.id === id)).filter((zone): zone is BodyZone => Boolean(zone));
  if (!zones.length) return selectZoneWorkout(template, positions, avoidIds, random);
  const equipment = mapEquipmentToExercise(template.mode, template.equipment);
  const avoid = new Set(avoidIds);
  const pool = EXERCISES.filter(ex => ex.mode === template.mode && matchesPosition(ex, positions) && (ex.equipment === equipment || ex.equipment === 'none'));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const target = template.targetCount ?? template.items.length;
  const groups: GeneratedExerciseItem[][] = zones.map(() => []);
  const used = new Set<string>();
  // Match exact candidates to quotas first, reassigning shared exercises when needed.
  const slots: number[] = [];
  for (let round = 0; slots.length < target && round < target; round++) {
    for (let i = 0; i < zones.length && slots.length < target; i++) slots.push(i);
  }
  const choices = slots.map(i => pool.filter(ex => ex.zone.includes(normalizeExerciseZone(zones[i].id))).sort((a,b) => Number(avoid.has(a.id)) - Number(avoid.has(b.id)) || Number(a.equipment !== equipment) - Number(b.equipment !== equipment)));
  const matched = new Map<string, number>();
  const assign = (slot: number, seen: Set<string>): boolean => {
    for (const ex of choices[slot]) {
      if (seen.has(ex.id)) continue;
      seen.add(ex.id);
      const previous = matched.get(ex.id);
      if (previous === undefined || assign(previous, seen)) { matched.set(ex.id, slot); return true; }
    }
    return false;
  };
  for (let slot = 0; slot < slots.length; slot++) assign(slot, new Set());
  const bySlot = new Map([...matched].map(([id, slot]) => [slot, id]));
  slots.forEach((i, slot) => {
    const exercise = choices[slot].find(ex => ex.id === bySlot.get(slot));
    if (!exercise) return;
    used.add(exercise.id);
    groups[i].push({ exercise: applyEnergyLevelToExercise(exercise, template.mode, template.energyLevel), isAdjacentSupport: false, targetZoneId: zones[i].id });
  });
  // Fill unfilled quotas only with adjacent candidates, preserving the same filter.
  for (let slot = 0; slot < slots.length && used.size < target; slot++) {
    if (bySlot.has(slot)) continue;
    const i = slots[slot];
    const primary = normalizeExerciseZone(zones[i].id);
    const neighbors = ADJACENT_ZONES[primary] ?? [];
    const options = pool.filter(ex => !used.has(ex.id) && !ex.zone.includes(primary) && neighbors.some(z => ex.zone.includes(z)));
    options.sort((a,b) => Number(avoid.has(a.id)) - Number(avoid.has(b.id)) || Number(a.equipment !== equipment) - Number(b.equipment !== equipment));
    const exercise = options[0];
    if (!exercise) continue;
    used.add(exercise.id);
    groups[i].push({ exercise: applyEnergyLevelToExercise(exercise, template.mode, template.energyLevel), isAdjacentSupport: true, targetZoneId: zones[i].id });
  }
  // Redistribute unused quotas when a zone has too little eligible content.
  let changed = true;
  while (changed && used.size < target) {
    changed = false;
    for (let i = 0; i < zones.length && used.size < target; i++) {
      const primary = normalizeExerciseZone(zones[i].id);
      const neighbors = ADJACENT_ZONES[primary] ?? [];
      const options = pool.filter(ex => !used.has(ex.id) && (ex.zone.includes(primary) || neighbors.some(z => ex.zone.includes(z))));
      options.sort((a,b) => Number(!a.zone.includes(primary)) - Number(!b.zone.includes(primary)) || Number(avoid.has(a.id)) - Number(avoid.has(b.id)));
      const ex = options[0];
      if (ex) { used.add(ex.id); groups[i].push({ exercise: applyEnergyLevelToExercise(ex, template.mode, template.energyLevel), isAdjacentSupport: !ex.zone.includes(primary), targetZoneId: zones[i].id }); changed = true; }
    }
  }
  const items = groups.flat();
  const estimatedTotalSec = items.reduce((sum, item, i) => sum + item.exercise.durationSec + (i < items.length - 1 ? item.exercise.restSec : 0), 0);
  return { ...template, items, estimatedTotalSec };
}
