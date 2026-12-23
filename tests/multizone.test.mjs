import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import App from '../src/App.tsx';
import { BodyMap } from '../src/components/BodyMap.tsx';
import { WorkoutBottomSheet } from '../src/components/WorkoutBottomSheet.tsx';
import { SafetyCheckModal } from '../src/components/SafetyCheckModal.tsx';
import { ModeTabs } from '../src/components/ModeTabs.tsx';
import { WorkoutPreview } from '../src/components/WorkoutPreview.tsx';
import { ALL_ZONES } from '../src/types/workout.ts';
import { EXERCISES } from '../src/data/exercises.ts';
import { generateMixedWorkout, workoutForPositions, rebuildWorkout, replaceExerciseAtIndex, normalizeExerciseZone, getSupportZone, buildWorkoutFromFavorite } from '../src/utils/workoutGenerator.ts';
import { matchesPosition } from '../src/utils/positionFilter.ts';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const zone = id => ALL_ZONES.find(item => item.id === id);
function setup() {
  const store = new Map([['bodyflow_onboarding_seen', 'true']]);
  const localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key) };
  globalThis.localStorage = localStorage;
  globalThis.window = { localStorage, scrollTo() {}, addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout, setInterval, clearInterval };
  globalThis.document = { documentElement: { classList: { add() {}, remove() {} }, style: {} }, addEventListener() {}, removeEventListener() {}, hidden: false };
  return () => { delete globalThis.localStorage; delete globalThis.window; delete globalThis.document; };
}

test('toggle selection across both sides, build and SOS gate, remove and reset', async () => {
  const cleanup = setup(); let root;
  try {
    await act(async () => { root = create(React.createElement(App)); });
    const map = () => root.root.findByType(BodyMap);
    await act(async () => map().findAllByProps({ 'aria-label': 'Выбрать зону: Шея' }).find(node => node.type === 'button').props.onClick());
    assert.equal(root.root.findByType(WorkoutBottomSheet).props.isOpen, false);
    await act(async () => map().props.onChangeSide('back'));
    await act(async () => map().props.onSelectZone(zone('lower-back')));
    assert.deepEqual(map().props.selectedZones.map(z => z.id), ['neck-front', 'lower-back']);
    assert.ok(map().findByProps({ 'aria-label': 'Убрать зону: Шея, спереди' }));
    assert.ok(map().findByProps({ 'aria-label': 'Убрать зону: Поясница, сзади' }));
    assert.ok(map().findAllByType('button').some(button => button.children.join('').includes('Собрать тренировку (2/3)')));
    await act(async () => map().props.onBuildSelection());
    assert.equal(root.root.findByType(WorkoutBottomSheet).props.isOpen, true);
    assert.equal(root.root.findByType(WorkoutBottomSheet).props.selectedZones.length, 2);
    await act(async () => root.root.findByType(WorkoutBottomSheet).props.onBuildWorkout());
    assert.equal(root.root.findByType(SafetyCheckModal).props.isOpen, true);
    await act(async () => root.root.findByType(SafetyCheckModal).props.onClose());
    await act(async () => map().findByProps({ 'aria-label': 'Убрать зону: Шея, спереди' }).props.onClick());
    assert.deepEqual(map().props.selectedZones.map(z => z.id), ['lower-back']);
    await act(async () => map().findByProps({ 'aria-label': 'Сбросить выбор зон' }).props.onClick());
    assert.equal(map().props.selectedZones.length, 0);
    assert.ok(map().findByProps({ 'aria-label': 'Перейти к быстрым сценариям' }));
  } finally { if (root) await act(async () => root.unmount()); cleanup(); }
});

test('mixed workouts balance available areas, preserve filters, neighbors and replacement roles', () => {
  for (const mode of ['sos', 'stretch', 'fitness']) for (const positions of [[], ['standing'], ['lying'], ['seated', 'standing']]) {
    const areas = [zone('neck-front'), zone('lower-back'), zone('quads')];
    const template = generateMixedWorkout(areas, { mode, durationMinutes: 15, equipment: 'none', energyLevel: 'gentle' });
    const result = workoutForPositions(template, positions, [], () => 0.5);
    assert.deepEqual(result.zoneIds, areas.map(x => x.id));
    assert.equal(new Set(result.items.map(i => i.exercise.id)).size, result.items.length);
    const assigned = new Map(areas.map(z => [z.id, 0]));
    let previousIndex = -1;
    for (const item of result.items) {
      assert.ok(matchesPosition(item.exercise, positions));
      assert.equal(item.exercise.mode, mode);
      const index = result.zoneIds.indexOf(item.targetZoneId);
      assert.ok(index >= previousIndex);
      previousIndex = index;
      assigned.set(item.targetZoneId, assigned.get(item.targetZoneId) + 1);
      assert.equal(item.isAdjacentSupport, !item.exercise.zone.includes(normalizeExerciseZone(item.targetZoneId)));
      if (item.isAdjacentSupport) assert.ok(getSupportZone(result, item.exercise));
    }
    if (result.items.length) {
      const alt = replaceExerciseAtIndex(result, 0, [], positions);
      if (alt) { assert.equal(alt.items[0].targetZoneId, result.items[0].targetZoneId); assert.ok(matchesPosition(alt.items[0].exercise, positions)); }
    }
    const fresh = workoutForPositions(template, positions, result.items.map(i => i.exercise.id), () => 0.3);
    assert.equal(fresh.items.length, result.items.length);
    assert.ok(fresh.items.every(item => matchesPosition(item.exercise, positions)));
    assert.deepEqual(rebuildWorkout(template, [], () => 0.5).zoneIds, template.zoneIds);
    if (positions.length === 0 && mode === 'sos') assert.ok([...assigned.values()].every(count => count >= 2));
  }
});

test('overlapping zones do not duplicate exercises and small pools return only eligible items', () => {
  const both = generateMixedWorkout([zone('neck-front'), zone('neck-back')], { mode: 'sos', durationMinutes: 15, equipment: 'none' });
  const result = workoutForPositions(both, ['seated'], [], () => 0.5);
  assert.equal(new Set(result.items.map(i => i.exercise.id)).size, result.items.length);
  assert.ok(result.items.every(item => item.exercise.positions.includes('seated')));
  const primary = EXERCISES.filter(ex => ex.mode === 'sos' && ex.equipment === 'none' && ex.positions.includes('seated') && ex.zone.includes('neck'));
  assert.ok(result.items.filter(item => !item.isAdjacentSupport).length <= primary.length);
});

test('favorite retains mixed selection and each slot target on restoration', () => {
  const workout = generateMixedWorkout([zone('neck-front'), zone('lower-back')], { mode: 'sos', durationMinutes: 10, equipment: 'none' });
  const favorite = { id: 'one', title: workout.title, zoneId: workout.zoneId, zoneIds: workout.zoneIds, zoneName: workout.zoneName, mode: workout.mode, side: workout.side, energyLevel: workout.energyLevel, equipment: workout.equipment, durationMinutes: workout.durationMinutes, exerciseIds: workout.items.map(i => i.exercise.id), exerciseTargetZoneIds: workout.items.map(i => i.targetZoneId), createdAtISO: new Date().toISOString() };
  const restored = buildWorkoutFromFavorite(favorite);
  assert.deepEqual(restored.zoneIds, workout.zoneIds);
  assert.deepEqual(restored.items.map(i => i.targetZoneId), workout.items.map(i => i.targetZoneId));
});


test('mode limits reject only new zones, reannounce attempts, and allow deselection', async () => {
  for (const [mode, limit] of [['sos', 3], ['stretch', 4], ['fitness', 4]]) {
    const cleanup = setup(); let root;
    try {
      await act(async () => { root = create(React.createElement(App)); });
      const map = () => root.root.findByType(BodyMap);
      if (mode !== 'sos') await act(async () => root.root.findByType(ModeTabs).props.onChange(mode));
      const ids = ['neck-front', 'shoulders', 'chest', 'abs', 'lower-back'];
      for (const id of ids.slice(0, limit)) await act(async () => map().props.onSelectZone(zone(id)));
      assert.equal(map().props.selectedZones.length, limit);
      assert.ok(map().findAllByType('button').some(button => button.children.join('').includes(`Собрать тренировку (${limit}/${limit})`)));
      await act(async () => map().props.onSelectZone(zone(ids[limit])));
      assert.deepEqual(map().props.selectedZones.map(z => z.id), ids.slice(0, limit));
      assert.match(map().findByProps({ role: 'status' }).children[0].children.join(''), new RegExp(`Максимум ${limit} зоны`));
      const firstId = map().props.zoneLimitNotice.id;
      await act(async () => map().props.onSelectZone(zone(ids[limit])));
      assert.ok(map().props.zoneLimitNotice.id > firstId);
      await act(async () => map().props.onSelectZone(zone(ids[1])));
      assert.equal(map().props.selectedZones.length, limit - 1);
      assert.equal(map().props.zoneLimitNotice, null);
      await act(async () => map().props.onSelectZone(zone(ids[limit])));
      assert.equal(map().props.selectedZones.length, limit);
      await act(async () => map().props.onResetSelection());
      assert.deepEqual(map().props.selectedZones, []);
      assert.ok(map().findByProps({ 'aria-label': 'Перейти к быстрым сценариям' }));
    } finally { if (root) await act(async () => root.unmount()); cleanup(); }
  }
});

test('reducing limit keeps the most recently selected zones in order and explains the change', async () => {
  const cleanup = setup(); let root;
  try {
    await act(async () => { root = create(React.createElement(App)); });
    const map = () => root.root.findByType(BodyMap);
    const tabs = () => root.root.findByType(ModeTabs);
    await act(async () => tabs().props.onChange('fitness'));
    for (const id of ['neck-front', 'shoulders', 'lower-back', 'quads']) await act(async () => map().props.onSelectZone(zone(id)));
    await act(async () => tabs().props.onChange('stretch'));
    assert.equal(map().props.selectedZones.length, 4);
    await act(async () => tabs().props.onChange('sos'));
    assert.deepEqual(map().props.selectedZones.map(z => z.id), ['shoulders', 'lower-back', 'quads']);
    assert.match(map().props.zoneLimitNotice.message, /Оставлены последние выбранные зоны/);
    assert.equal(tabs().props.mode, 'sos');
    await act(async () => map().props.onResetSelection());
    assert.equal(map().props.zoneLimitNotice, null);
  } finally { if (root) await act(async () => root.unmount()); cleanup(); }
});

test('limited SOS selection uses safety gate and supports filter, replacement and rebuild', async () => {
  const cleanup = setup(); let root;
  try {
    await act(async () => { root = create(React.createElement(App)); });
    const map = () => root.root.findByType(BodyMap);
    for (const id of ['neck-front', 'lower-back', 'quads']) await act(async () => map().props.onSelectZone(zone(id)));
    await act(async () => map().props.onSelectZone(zone('chest')));
    await act(async () => map().props.onBuildSelection());
    await act(async () => root.root.findByType(WorkoutBottomSheet).props.onBuildWorkout());
    assert.equal(root.root.findByType(SafetyCheckModal).props.isOpen, true);
    assert.equal(root.root.findAllByType(WorkoutPreview).length, 0);
    const selected = map().props.selectedZones;
    const template = generateMixedWorkout(selected, { mode: 'sos', durationMinutes: 15, equipment: 'none' });
    const filtered = workoutForPositions(template, ['standing']);
    assert.equal(filtered.zoneIds.length, 3);
    assert.ok(filtered.items.every(i => matchesPosition(i.exercise, ['standing'])));
    if (filtered.items.length) {
      const replaced = replaceExerciseAtIndex(filtered, 0, [], ['standing']);
      if (replaced) assert.equal(replaced.items[0].targetZoneId, filtered.items[0].targetZoneId);
    }
    const rebuilt = workoutForPositions(template, ['standing'], filtered.items.map(i => i.exercise.id));
    assert.equal(rebuilt.zoneIds.length, 3);
    assert.ok(rebuilt.items.every(i => matchesPosition(i.exercise, ['standing'])));
    await act(async () => root.root.findByType(SafetyCheckModal).props.onClose());
  } finally { if (root) await act(async () => root.unmount()); cleanup(); }
});
