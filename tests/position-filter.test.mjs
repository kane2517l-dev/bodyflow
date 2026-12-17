import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import { EXERCISES } from '../src/data/exercises.ts';
import { QUICK_SCENARIOS } from '../src/types/workout.ts';
import { togglePosition, matchesPosition, loadPositionFilter, savePositionFilter } from '../src/utils/positionFilter.ts';
import { generateWorkout, workoutForPositions, replaceExerciseAtIndex, getSupportZone } from '../src/utils/workoutGenerator.ts';
import { WorkoutPreview } from '../src/components/WorkoutPreview.tsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const make = (mode = 'sos', zoneId = 'neck-front') => generateWorkout({ zoneId, mode, side: 'front', durationMinutes: 10, equipment: 'none' });

test('classification covers dataset; floor, sitting and standing instructions are tagged appropriately', () => {
  assert.ok(EXERCISES.every(ex => ex.positions.length && ex.positions.every(p => ['seated', 'standing', 'lying'].includes(p))));
  const get = id => EXERCISES.find(ex => ex.id === id).positions;
  assert.deepEqual(get('sos-05'), ['lying']);
  assert.deepEqual(get('sos-11'), ['lying']);
  assert.deepEqual(get('fit-14'), ['seated']);
  assert.deepEqual(get('fit-06'), ['standing']);
  assert.ok(get('sos-01').includes('seated') && get('sos-01').includes('standing'));
});

test('multi-select normalizes empty and all options to any, persists and handles bad storage', () => {
  let filter = togglePosition([], 'seated');
  filter = togglePosition(filter, 'standing');
  assert.deepEqual(filter, ['seated', 'standing']);
  assert.deepEqual(togglePosition(filter, 'lying'), []);
  assert.deepEqual(togglePosition(['seated'], 'seated'), []);
  assert.deepEqual(togglePosition(filter, null), []);
  let value;
  globalThis.window = { localStorage: { getItem: () => value, setItem: (_, next) => { value = next; } } };
  try {
    savePositionFilter(filter); assert.deepEqual(loadPositionFilter(), filter);
    value = 'bad'; assert.deepEqual(loadPositionFilter(), []);
    Object.defineProperty(window, 'localStorage', { get() { throw Error('blocked'); } });
    assert.deepEqual(loadPositionFilter(), []); assert.doesNotThrow(() => savePositionFilter(filter));
  } finally { delete globalThis.window; }
});

test('filtered sets, replacement, exhausted pools and curated scenarios respect positions', () => {
  for (const mode of ['sos', 'stretch', 'fitness']) {
    const original = make(mode);
    for (const positions of [['seated'], ['standing'], ['lying'], ['seated', 'standing']]) {
      const filtered = workoutForPositions(original, positions, [], () => 0.5);
      assert.ok(filtered.items.every(({ exercise }) => matchesPosition(exercise, positions) && (exercise.zone.includes('neck') || getSupportZone(filtered, exercise)) && exercise.mode === mode));
      assert.ok(filtered.items.length <= original.items.length);
      if (filtered.items.length) {
        const replacement = replaceExerciseAtIndex(filtered, 0, [], positions);
        if (replacement) assert.ok(replacement.items.every(({ exercise }) => matchesPosition(exercise, positions) && (exercise.zone.includes('neck') || getSupportZone(replacement, exercise))));
      }
      const again = workoutForPositions(original, positions, filtered.items.map(x => x.exercise.id), () => 0.5);
      assert.equal(again.items.length, filtered.items.length);
      assert.ok(again.items.every(({ exercise }) => matchesPosition(exercise, positions)));
    }
  }
  const empty = workoutForPositions(make('fitness', 'feet'), ['seated']);
  assert.equal(empty.items.length, 0);
  const scenario = QUICK_SCENARIOS.find(s => s.fixedExerciseIds?.length);
  const template = generateWorkout({ zoneId: scenario.zoneId, mode: scenario.mode, side: scenario.side, durationMinutes: scenario.durationMinutes, equipment: 'none', scenario });
  assert.ok(workoutForPositions(template, ['seated', 'standing']).items.every(({ exercise }) => matchesPosition(exercise, ['seated', 'standing'])));
  assert.equal(workoutForPositions(template, []), template);
});

test('filter chips expose selected state and prevent starting an empty set', async () => {
  globalThis.window = { setTimeout, clearTimeout, addEventListener() {}, removeEventListener() {} };
  let root; let selected;
  try {
    await act(async () => { root = create(React.createElement(WorkoutPreview, { workout: workoutForPositions(make('fitness', 'feet'), ['seated']), positionFilter: ['seated'], isPositionPoolShort: true, onPositionFilterChange(p) { selected = p; }, isFavorite: false, onBack() {}, onReplaceExercise() {}, onRebuildWorkout() {}, onToggleFavorite() {}, onStartWorkout() {} })); });
    const chips = root.root.findByProps({ 'aria-label': 'Положение тела' }).findAllByType('button');
    assert.equal(chips.find(x => x.children.includes('Сидя')).props['aria-pressed'], true);
    await act(async () => chips.find(x => x.children.includes('Стоя')).props.onClick());
    assert.deepEqual(selected, ['seated', 'standing']);
    const start = root.root.findAllByType('button').find(x => x.findAllByType('span').some(span => span.children.includes('Начать тренировку')));
    assert.equal(start.props.disabled, true);
    assert.ok(root.root.findAllByProps({ role: 'status' }).some(x => x.children.join('').includes('упражнений пока нет')));
  } finally { if (root) await act(async () => root.unmount()); delete globalThis.window; }
});

