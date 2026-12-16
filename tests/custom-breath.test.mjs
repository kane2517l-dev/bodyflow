import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import { buildCustomBreathStages, DEFAULT_CUSTOM_BREATH, isValidCustomBreath, loadCustomBreathPresets, saveCustomBreathPresets } from '../src/utils/customBreath.ts';
import { flattenBreathSession, getSessionTotalSec } from '../src/utils/breathwork.ts';
import { getBreathPhaseVoice, stopBreathVoice } from '../src/utils/breathVoiceAudio.ts';
import { CustomBreathSetup } from '../src/components/CustomBreathSetup.tsx';
import { BreathPracticeScreen } from '../src/components/BreathPracticeScreen.tsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('custom sessions skip zero phases and respect exact time and rounds', () => {
  const config = { ...DEFAULT_CUSTOM_BREATH, inhale: 4, holdIn: 7, exhale: 8, holdOut: 0, minutes: 3 };
  const stages = buildCustomBreathStages(config);
  const flat = flattenBreathSession(stages);
  assert.equal(getSessionTotalSec(stages), 180);
  assert.equal(stages[0].cycles[0].rounds, 9);
  assert.equal(stages[0].cycles[1].isPartial, true);
  assert.deepEqual(flat.slice(-2).map(e => [e.phase.kind, e.phase.durationSec]), [['inhale', 4], ['hold-in', 5]]);
  assert.ok(flat.every(e => e.phase.durationSec > 0));
  assert.deepEqual(flat.slice(0, 3).map(e => getBreathPhaseVoice(e, true)), ['inhale', 'hold', 'exhale']);
  const rounds = buildCustomBreathStages({ ...config, mode: 'rounds', rounds: 5, holdOut: 2 });
  assert.equal(getSessionTotalSec(rounds), 105);
  assert.equal(flattenBreathSession(rounds).length, 20);
  assert.equal(getBreathPhaseVoice(flattenBreathSession(rounds)[3], true), 'hold');
  assert.equal(isValidCustomBreath({ ...config, inhale: 0, holdIn: 0, exhale: 0, holdOut: 0 }), false);
  assert.throws(() => buildCustomBreathStages({ ...config, inhale: 0, holdIn: 0, exhale: 0, holdOut: 0 }));
  assert.equal(isValidCustomBreath({ ...config, inhale: 1.5 }), false);
});

test('presets persist safely and reject malformed data', () => {
  const map = new Map();
  globalThis.localStorage = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
  try {
    assert.equal(saveCustomBreathPresets([DEFAULT_CUSTOM_BREATH]), true);
    assert.deepEqual(loadCustomBreathPresets(), [DEFAULT_CUSTOM_BREATH]);
    map.set('bodyflow_custom_breath_presets_v1', '[null,{"inhale":5}]');
    assert.deepEqual(loadCustomBreathPresets(), []);
    globalThis.localStorage.setItem = () => { throw new Error('denied'); };
    assert.equal(saveCustomBreathPresets([DEFAULT_CUSTOM_BREATH]), false);
  } finally { delete globalThis.localStorage; }
});

test('builder supports presets, direct input, modes, and blocks an empty cycle', async () => {
  const map = new Map();
  globalThis.localStorage = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
  let root; let started;
  try {
    await act(async () => { root = create(React.createElement(CustomBreathSetup, { onBack() {}, onStart: value => { started = value; } })); });
    const button = label => root.root.findAllByType('button').find(b => b.children.includes(label));
    await act(async () => button('4·7·8·0').props.onClick());
    assert.equal(root.root.findByProps({ 'aria-label': 'Выдох, сек' }).props.value, 8);
    await act(async () => button('По количеству кругов').props.onClick());
    assert.match(JSON.stringify(root.toJSON()), /03:10/);
    await act(async () => button('Сохранить').props.onClick());
    assert.equal(loadCustomBreathPresets()[0].holdOut, 0);
    await act(async () => root.root.findByProps({ 'aria-label': 'Удалить пресет 1' }).props.onClick());
    assert.deepEqual(loadCustomBreathPresets(), []);
    for (const label of ['Вдох, сек', 'Задержка после вдоха, сек', 'Выдох, сек', 'Задержка после выдоха, сек']) {
      await act(async () => root.root.findByProps({ 'aria-label': label }).props.onChange({ target: { value: '0' } }));
    }
    assert.equal(button('Начать свой ритм').props.disabled, true);
    await act(async () => root.root.findByProps({ 'aria-label': 'Вдох, сек' }).props.onChange({ target: { value: '6' } }));
    await act(async () => button('Начать свой ритм').props.onClick());
    assert.equal(started.inhale, 6);
    assert.equal(started.mode, 'rounds');
  } finally { if (root) await act(async () => root.unmount()); delete globalThis.localStorage; }
});

test('custom player pauses and completes the requested number of rounds', async () => {
  const listeners = new Map();
  globalThis.window = { setTimeout, clearTimeout, setInterval, clearInterval, addEventListener() {}, removeEventListener() {} };
  globalThis.document = { hidden: false, addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); }, removeEventListener(type, fn) { listeners.get(type)?.delete(fn); } };
  const stages = buildCustomBreathStages({ ...DEFAULT_CUSTOM_BREATH, inhale: 1, holdIn: 0, exhale: 0, holdOut: 0, mode: 'rounds', rounds: 2 });
  let root; let summary;
  try {
    await act(async () => { root = create(React.createElement(BreathPracticeScreen, { presetId: 10, isCustom: true, stages, isVoiceEnabled: false, onChangeVoice() {}, isSoundEnabled: false, isVibrationEnabled: false, onExit() {}, onComplete: value => { summary = value; } })); });
    assert.doesNotMatch(JSON.stringify(root.toJSON()), /Подготовка к этапу/);
    const buttons = () => root.root.findAllByType('button');
    const pause = buttons().find(b => b.findAllByType('span').some(span => span.children.includes('Пауза')));
    await act(async () => pause.props.onClick());
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 250)); });
    assert.equal(summary, undefined);
    const resume = buttons().find(b => b.findAllByType('span').some(span => span.children.includes('Продолжить')));
    await act(async () => resume.props.onClick());
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 1200)); });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 1200)); });
    assert.equal(summary?.completedCircles, 2);
  } finally {
    if (root) await act(async () => root.unmount());
    stopBreathVoice(); delete globalThis.window; delete globalThis.document;
  }
});

test('a truncated final cycle completes without counting an extra round', async () => {
  globalThis.window = { setTimeout, clearTimeout, setInterval, clearInterval, addEventListener() {}, removeEventListener() {} };
  globalThis.document = { hidden: false, addEventListener() {}, removeEventListener() {} };
  const stage = buildCustomBreathStages({ ...DEFAULT_CUSTOM_BREATH, mode: 'rounds', rounds: 1 })[0];
  const phase = { kind: 'inhale', command: 'ВДОХ', durationSec: 0.12 };
  const stages = [{ ...stage, cycles: [{ rounds: 1, phases: [phase] }, { rounds: 1, phases: [phase], isPartial: true }] }];
  let root; let summary;
  try {
    await act(async () => { root = create(React.createElement(BreathPracticeScreen, { presetId: 10, isCustom: true, stages, isVoiceEnabled: false, onChangeVoice() {}, isSoundEnabled: false, isVibrationEnabled: false, onExit() {}, onComplete: value => { summary = value; } })); });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 300)); });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 300)); });
    assert.equal(summary?.completedCircles, 1);
  } finally {
    if (root) await act(async () => root.unmount());
    stopBreathVoice(); delete globalThis.window; delete globalThis.document;
  }
});

test('custom rhythm entry is a compact themed chip and opens its constructor', async () => {
  const { BreathSetupScreen } = await import('../src/components/BreathSetupScreen.tsx');
  let opened = false;
  let root;
  try {
    await act(async () => { root = create(React.createElement(BreathSetupScreen, {
      presetId: 10, isVoiceEnabled: true, isSoundEnabled: true, isVibrationEnabled: true,
      onChangePreset() {}, onChangeVoice() {}, onChangeSound() {}, onChangeVibration() {}, onStart() {},
      onCustomRhythm: () => { opened = true; },
    })); });
    const chip = root.root.findAllByType('button').find(button => button.children.includes('Свой ритм'));
    assert.ok(chip);
    assert.match(chip.props.className, /self-start/);
    assert.match(chip.props.className, /bg-amber-50\/80/);
    assert.match(chip.props.className, /dark:bg-slate-800\/75/);
    assert.match(chip.props.className, /dark:text-amber-100\/90/);
    assert.match(chip.props.className, /min-h-11/);
    assert.doesNotMatch(chip.props.className, /bg-rose/);
    const layout = JSON.stringify(root.toJSON());
    assert.ok(layout.indexOf('Дыхательный коктейль') < layout.indexOf('Формат времени'));
    assert.ok(layout.indexOf('Формат времени') < layout.indexOf('Свой ритм'));
    assert.doesNotMatch(chip.props.className, /\bw-full\b/);
    await act(async () => chip.props.onClick());
    assert.equal(opened, true);
  } finally { if (root) await act(async () => root.unmount()); }
});


test('builder keeps the start action visible and shows a non-interactive fade only when there is more content', async () => {
  const map = new Map();
  globalThis.localStorage = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const scrollNode = { scrollTop: 0, clientHeight: 200, scrollHeight: 500 };
  let root;
  try {
    await act(async () => {
      root = create(React.createElement(CustomBreathSetup, { onBack() {}, onStart() {} }), {
        createNodeMock: element => element.props.role === 'region' ? scrollNode : {},
      });
    });
    const region = root.root.findByProps({ role: 'region' });
    assert.match(region.props.className, /overflow-y-auto/);
    const footer = root.root.findByType('footer');
    assert.match(footer.props.className, /sticky bottom-0/);
    assert.match(footer.props.className, /dark:bg-slate-900/);
    const fade = () => root.root.findAllByType('div').find(node => node.props.className?.includes('pointer-events-none'));
    assert.match(fade().props.className, /opacity-100/);
    assert.match(fade().props.className, /dark:from-slate-950/);
    scrollNode.scrollTop = 300;
    await act(async () => region.props.onScroll());
    assert.match(fade().props.className, /opacity-0/);
    assert.ok(root.root.findAllByType('button').some(button => button.children.includes('Начать свой ритм')));
  } finally {
    if (root) await act(async () => root.unmount());
    delete globalThis.localStorage; delete globalThis.window;
  }
});

test('builder navigation separates returning to the cocktail and closing to home', async () => {
  let back = 0; let close = 0; let root;
  try {
    await act(async () => { root = create(React.createElement(CustomBreathSetup, { onBack: () => back++, onClose: () => close++, onStart() {} })); });
    const closeButton = root.root.findByProps({ 'aria-label': 'Закрыть и вернуться на главный экран' });
    assert.equal(closeButton.props.title, 'Закрыть');
    assert.match(closeButton.props.className, /h-11 w-11/);
    const backButton = root.root.findAllByType('button').find(button => button.children.includes(' К дыхательному коктейлю'));
    assert.ok(backButton);
    assert.match(backButton.props.className, /bg-orange-50/);
    assert.match(backButton.props.className, /dark:text-slate-100/);
    await act(async () => backButton.props.onClick());
    assert.equal(back, 1);
    assert.equal(close, 0);
    await act(async () => closeButton.props.onClick());
    assert.equal(back, 1);
    assert.equal(close, 1);
  } finally { if (root) await act(async () => root.unmount()); }
});
