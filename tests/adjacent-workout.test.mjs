import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import { EXERCISES } from '../src/data/exercises.ts';
import { ALL_ZONES } from '../src/types/workout.ts';
import { matchesPosition } from '../src/utils/positionFilter.ts';
import { generateWorkout, workoutForPositions, rebuildWorkout, replaceExerciseAtIndex, normalizeExerciseZone, getSupportZone, ADJACENT_ZONES } from '../src/utils/workoutGenerator.ts';
import { WorkoutPreview } from '../src/components/WorkoutPreview.tsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('all zones prioritize matching exercises and fill only from neighbors with the selected posture', () => {
  for (const mode of ['sos', 'stretch', 'fitness']) for (const zone of ALL_ZONES) for (const positions of [[], ['seated'], ['standing'], ['lying'], ['seated', 'standing']]) {
    const template = generateWorkout({ zoneId: zone.id, mode, side: zone.side, durationMinutes: 10, equipment: 'none' });
    const workout = workoutForPositions(template, positions, [], () => 0.5);
    const canonical = normalizeExerciseZone(zone.id);
    const eligible = EXERCISES.filter(ex => ex.mode === mode && ex.equipment === 'none' && matchesPosition(ex, positions));
    const primary = eligible.filter(ex => ex.zone.includes(canonical));
    const support = eligible.filter(ex => !ex.zone.includes(canonical) && (ADJACENT_ZONES[canonical] ?? []).some(z => ex.zone.includes(z)));
    assert.equal(workout.items.length, Math.min(template.targetCount, primary.length + support.length), `${mode} ${zone.id}`);
    assert.equal(workout.items.filter(i => !i.isAdjacentSupport).length, Math.min(template.targetCount, primary.length));
    assert.equal(new Set(workout.items.map(i => i.exercise.id)).size, workout.items.length);
    for (const item of workout.items) {
      assert.ok(matchesPosition(item.exercise, positions));
      assert.equal(item.isAdjacentSupport, !item.exercise.zone.includes(canonical));
      if (item.isAdjacentSupport) assert.ok(getSupportZone(workout, item.exercise));
    }
    const next = workoutForPositions(template, positions, workout.items.map(i => i.exercise.id), () => 0.5);
    assert.equal(next.items.length, workout.items.length);
    assert.equal(next.items.filter(i => !i.isAdjacentSupport).length, Math.min(template.targetCount, primary.length));
    if (workout.items.length) {
      const replaced = replaceExerciseAtIndex(workout, 0, [], positions);
      if (replaced) assert.ok(replaced.items.every(i => matchesPosition(i.exercise, positions) && (i.exercise.zone.includes(canonical) || getSupportZone(replaced, i.exercise))));
    }
  }
});

test('new sets use target zone even when previous IDs exhaust it and never pull unrelated areas', () => {
  const template = generateWorkout({ zoneId: 'chest', mode: 'stretch', side: 'front', durationMinutes: 15, equipment: 'none' });
  const next = rebuildWorkout(template, template.items.map(i => i.exercise.id), () => 0.5);
  const primary = EXERCISES.filter(e => e.mode === 'stretch' && e.equipment === 'none' && e.zone.includes('chest'));
  assert.equal(next.items.filter(i => !i.isAdjacentSupport).length, Math.min(primary.length, next.targetCount));
  assert.ok(next.items.every(i => !i.isAdjacentSupport || getSupportZone(next, i.exercise)));
});

test('preview labels support exercises and buttons navigate to the actual side', async () => {
  globalThis.window = { setTimeout, clearTimeout, addEventListener() {}, removeEventListener() {} };
  let root, selected;
  const workout = generateWorkout({ zoneId: 'neck-front', mode: 'sos', side: 'front', durationMinutes: 15, equipment: 'none' });
  try {
    await act(async () => { root = create(React.createElement(WorkoutPreview, { workout, isFavorite: false, onBack() {}, onReplaceExercise() {}, onRebuildWorkout() {}, onToggleFavorite() {}, onStartWorkout() {}, onOpenSupportZone(zone) { selected = zone; } })); });
    const zone = workout.items.map(i => getSupportZone(workout, i.exercise)).find(Boolean);
    assert.ok(zone);
    const chip = root.root.findAllByType('button').find(button => button.children.join("").includes(`${zone.name} →`));
    assert.ok(chip);
    await act(async () => chip.props.onClick());
    assert.equal(selected.id, zone.id);
    assert.equal(selected.side, zone.side);
    assert.ok(root.root.findAllByType('span').some(span => span.children.join('').includes(`Смежная зона: ${zone.name}`)));
  } finally { if (root) await act(async () => root.unmount()); delete globalThis.window; }
});
