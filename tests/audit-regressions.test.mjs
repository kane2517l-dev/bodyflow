import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import App from '../src/App.tsx';
import { BodyMap } from '../src/components/BodyMap.tsx';
import { WorkoutBottomSheet } from '../src/components/WorkoutBottomSheet.tsx';
import { SafetyCheckModal } from '../src/components/SafetyCheckModal.tsx';
import { QuickScenarios } from '../src/components/QuickScenarios.tsx';
import { WorkoutPreview } from '../src/components/WorkoutPreview.tsx';
import { ModeTabs } from '../src/components/ModeTabs.tsx';
import { QUICK_SCENARIOS } from '../src/types/workout.ts';
import { generateWorkout, workoutForPositions } from '../src/utils/workoutGenerator.ts';
import { matchesPosition } from '../src/utils/positionFilter.ts';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
function setup() {
  const store = new Map([['bodyflow_onboarding_seen', 'true']]);
  const localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
  globalThis.localStorage = localStorage;
  globalThis.window = { localStorage, scrollTo() {}, addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout, setInterval, clearInterval };
  globalThis.document = { documentElement: { classList: { add() {}, remove() {} }, style: {} }, addEventListener() {}, removeEventListener() {}, hidden: false };
  return () => { delete globalThis.window; delete globalThis.document; delete globalThis.localStorage; };
}

test('zone selection build passes through SOS safety, cancellation does not enter preview', async () => {
  const cleanup = setup(); let root;
  try {
    await act(async () => { root = create(React.createElement(App)); });
    const map = () => root.root.findByType(BodyMap);
    await act(async () => map().findAllByProps({ 'aria-label': 'Выбрать зону: Шея' }).find(n => n.type === 'button').props.onClick());
    await act(async () => map().props.onBuildSelection());
    await act(async () => root.root.findByType(WorkoutBottomSheet).props.onBuildWorkout());
    assert.equal(root.root.findByType(SafetyCheckModal).props.isOpen, true);
    assert.equal(root.root.findAllByType(WorkoutPreview).length, 0);
    await act(async () => root.root.findByType(SafetyCheckModal).props.onClose());
    assert.equal(root.root.findByType(SafetyCheckModal).props.isOpen, false);
    assert.equal(root.root.findAllByType(WorkoutPreview).length, 0);
  } finally { if (root) await act(async () => root.unmount()); cleanup(); }
});

test('scenario mode tracks tab and switching body sides preserves visible selection chips', async () => {
  const cleanup = setup(); let root;
  try {
    await act(async () => { root = create(React.createElement(App)); });
    const tabs = () => root.root.findByType(ModeTabs);
    await act(async () => tabs().props.onChange('stretch'));
    const scenario = QUICK_SCENARIOS.find(x => x.id === 'office-neck');
    await act(async () => root.root.findByType(QuickScenarios).props.onSelectScenario(scenario));
    assert.equal(tabs().props.mode, 'sos');
    const map = () => root.root.findByType(BodyMap);
    assert.equal(map().props.selectedZoneId, 'neck-back');
    await act(async () => map().props.onChangeSide('front'));
    assert.equal(map().props.side, 'front');
    assert.equal(map().props.selectedZoneId, 'neck-back');
    assert.ok(map().findByProps({ 'aria-label': 'Убрать зону: Шея, сзади' }));
  } finally { if (root) await act(async () => root.unmount()); cleanup(); }
});

test('filtered morning routine keeps ordered slot roles without duplicate exercises', () => {
  const scenario = QUICK_SCENARIOS.find(s => s.id === 'morning-full-body');
  const original = generateWorkout({ zoneId: scenario.zoneId, mode: scenario.mode, side: scenario.side, durationMinutes: scenario.durationMinutes, equipment: 'none', scenario });
  for (const positions of [['seated'], ['standing'], ['lying'], ['standing', 'seated']]) {
    const result = workoutForPositions(original, positions, [], () => 0.5);
    assert.ok(result.items.length <= original.items.length);
    assert.equal(new Set(result.items.map(i => i.exercise.id)).size, result.items.length);
    let from = 0;
    for (const item of result.items) {
      assert.ok(matchesPosition(item.exercise, positions));
      const index = original.items.findIndex((slot, idx) => idx >= from && item.exercise.mode === slot.exercise.mode && item.exercise.zone.includes(slot.exercise.zone[0]));
      assert.ok(index >= from, item.exercise.id);
      from = index + 1;
    }
  }
});

test('unavailable replacements are disabled and no-alternative status is honest', async () => {
  const cleanup = setup(); let root;
  const workout = generateWorkout({ zoneId: 'neck-front', mode: 'fitness', side: 'front', durationMinutes: 10, equipment: 'none' });
  try {
    await act(async () => { root = create(React.createElement(WorkoutPreview, { workout, isFavorite: false, onBack() {}, onReplaceExercise() { throw Error('unexpected'); }, onRebuildWorkout() { return false; }, onToggleFavorite() {}, onStartWorkout() {} })); });
    assert.ok(root.root.findAllByType('button').some(b => b.props['aria-label']?.startsWith('Заменить упражнение:') && b.props.disabled));
    await act(async () => root.root.findByProps({ title: 'Подобрали новые упражнения для этой зоны' }).props.onClick());
    assert.equal(root.root.findByProps({ 'aria-live': 'polite' }).children[0], 'Других подходящих упражнений пока нет');
    const card = root.root.findAllByProps({ role: 'button' }).find(n => n.props.onKeyDown);
    let prevented = false;
    await act(async () => card.props.onKeyDown({ key: 'Enter', target: {}, currentTarget: {}, preventDefault() { prevented = true; } }));
    assert.equal(prevented, false);
    assert.equal(card.props['aria-expanded'], false);
  } finally { if (root) await act(async () => root.unmount()); cleanup(); }
});

test('SOS support-zone chip invokes same safety gate before switching preview', async () => {
  const cleanup = setup(); let root, previewRoot;
  try {
    await act(async () => { root = create(React.createElement(App)); });
    const map = root.root.findByType(BodyMap);
    const workout = generateWorkout({ zoneId: 'neck-front', mode: 'sos', side: 'front', durationMinutes: 15, equipment: 'none' });
    await act(async () => { previewRoot = create(React.createElement(WorkoutPreview, { workout, isFavorite: false, onBack() {}, onReplaceExercise() {}, onRebuildWorkout() {}, onToggleFavorite() {}, onStartWorkout() {}, onOpenSupportZone: map.props.onOpenZoneExercises })); });
    const chip = previewRoot.root.findAllByType('button').find(button => button.children.join('').includes('Плечи →'));
    assert.ok(chip);
    await act(async () => chip.props.onClick());
    assert.equal(root.root.findByType(SafetyCheckModal).props.isOpen, true);
    assert.equal(root.root.findByType(BodyMap).props.selectedZoneId, null);
    await act(async () => root.root.findByType(SafetyCheckModal).props.onClose());
    assert.equal(root.root.findByType(BodyMap).props.selectedZoneId, null);
  } finally { if (previewRoot) await act(async () => previewRoot.unmount()); if (root) await act(async () => root.unmount()); cleanup(); }
});
