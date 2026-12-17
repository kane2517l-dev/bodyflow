import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import { EXERCISES } from '../src/data/exercises.ts';
import { QUICK_SCENARIOS } from '../src/types/workout.ts';
import { generateWorkout, rebuildWorkout, loadRecentWorkoutIds, saveRecentWorkoutIds } from '../src/utils/workoutGenerator.ts';
import { WorkoutPreview } from '../src/components/WorkoutPreview.tsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const makeWorkout = (mode = 'sos', equipment = 'none') => generateWorkout({ zoneId: 'neck-front', mode, side: 'front', durationMinutes: 10, energyLevel: 'gentle', equipment });

test('new sets keep settings, size and equipment; avoid current and persisted IDs when possible', () => {
  for (const [mode, equipment] of [['sos', 'none'], ['stretch', 'none'], ['fitness', 'bands']]) {
    const first = makeWorkout(mode, equipment);
    const second = rebuildWorkout(first, [], () => 0.5);
    assert.equal(second.items.length, first.items.length);
    assert.equal(new Set(second.items.map(item => item.exercise.id)).size, second.items.length);
    assert.deepEqual([second.mode, second.zoneId, second.energyLevel, second.equipment], [mode, first.zoneId, 'gentle', equipment]);
    const firstIds = new Set(first.items.map(item => item.exercise.id));
    assert.ok(second.items.some(item => !firstIds.has(item.exercise.id)));
    assert.ok(second.items.every(item => item.exercise.mode === mode && (item.exercise.equipment === equipment || item.exercise.equipment === 'none')));
    assert.equal(second.estimatedTotalSec, second.items.reduce((sum, item, index) => sum + item.exercise.durationSec + (index < second.items.length - 1 ? item.exercise.restSec : 0), 0));
    const third = rebuildWorkout(first, second.items.map(item => item.exercise.id), () => 0.5);
    const available = EXERCISES.filter(ex => ex.mode === mode && (ex.equipment === equipment || ex.equipment === 'none') && !firstIds.has(ex.id) && !second.items.some(item => item.exercise.id === ex.id)).length;
    assert.ok(third.items.filter(item => !firstIds.has(item.exercise.id) && !second.items.some(old => old.exercise.id === item.exercise.id)).length >= Math.min(available, first.items.length));
  }
});

test('exhausted pool falls back without empty slots and full-body keeps each slot mode', () => {
  const base = makeWorkout();
  const all = EXERCISES.filter(ex => ex.mode === 'sos' && ex.equipment === 'none').map(exercise => ({ exercise, isAdjacentSupport: false }));
  const exhausted = rebuildWorkout({ ...base, items: all });
  assert.equal(exhausted.items.length, all.length);
  assert.equal(new Set(exhausted.items.map(item => item.exercise.id)).size, all.length);
  const scenario = QUICK_SCENARIOS.find(item => item.fixedExerciseIds?.length);
  const workout = generateWorkout({ zoneId: scenario.zoneId, mode: scenario.mode, side: scenario.side, durationMinutes: scenario.durationMinutes, equipment: 'none', scenario });
  const next = rebuildWorkout(workout, []);
  assert.equal(next.items.length, workout.items.length);
  assert.deepEqual(next.items.map(item => item.exercise.mode), workout.items.map(item => item.exercise.mode));
});

test('recent sets are scoped by mode and scenario or zone and tolerate unavailable storage', () => {
  const store = new Map();
  globalThis.window = { localStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) } };
  try {
    saveRecentWorkoutIds('sos', 'zone:neck-front', ['a', 'b']);
    assert.deepEqual(loadRecentWorkoutIds('sos', 'zone:neck-front'), ['a', 'b']);
    assert.deepEqual(loadRecentWorkoutIds('stretch', 'zone:neck-front'), []);
    assert.deepEqual(loadRecentWorkoutIds('sos', 'scenario:neck-front'), []);
    window.localStorage.getItem = () => '{bad';
    assert.deepEqual(loadRecentWorkoutIds('sos', 'zone:neck-front'), []);
    window.localStorage.setItem = () => { throw Error('blocked'); };
    assert.doesNotThrow(() => saveRecentWorkoutIds('sos', 'x', ['a']));
  } finally { delete globalThis.window; }
});

test('preview offers new set and keeps individual replacement buttons', async () => {
  globalThis.window = { setTimeout, clearTimeout, addEventListener() {}, removeEventListener() {} };
  let root; let calls = 0;
  try {
    await act(async () => { root = create(React.createElement(WorkoutPreview, { workout: makeWorkout(), isFavorite: false, onBack() {}, onReplaceExercise() {}, onRebuildWorkout() { calls++; }, onToggleFavorite() {}, onStartWorkout() {} })); });
    const control = root.root.findByProps({ title: 'Подобрали новые упражнения для этой зоны' });
    assert.ok(root.root.findAllByType('button').some(button => button.props['aria-label']?.startsWith('Заменить упражнение:')));
    await act(async () => control.props.onClick());
    assert.equal(calls, 1);
    assert.equal(root.root.findByProps({ role: 'status' }).children[0], 'Подобрали новые упражнения для этой зоны');
  } finally { if (root) await act(async () => root.unmount()); delete globalThis.window; }
});
