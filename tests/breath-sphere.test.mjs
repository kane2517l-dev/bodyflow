import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import { BREATH_SPHERE_MAX as max, BREATH_SPHERE_MIN as min, BREATH_SPHERE_NEUTRAL as neutral, getBreathSphereScale as scale, normalizeBreathPhase } from '../src/utils/breathPhase.ts';
import { flattenBreathSession, buildBreathStages } from '../src/utils/breathwork.ts';
import { buildCustomBreathStages } from '../src/utils/customBreath.ts';
import { breathCueEngine, cuePhaseForKind } from '../src/utils/breathCueAudio.ts';
import { getBreathPhaseVoice } from '../src/utils/breathVoiceAudio.ts';
import { BreathPracticeScreen } from '../src/components/BreathPracticeScreen.tsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);

test('phase names, cue directions and scale endpoints agree in both languages', () => {
  for (const name of ['inhale', 'nadi-inhale-left', 'nadi-inhale-right', 'ВДОХ']) {
    assert.equal(normalizeBreathPhase(name), 'inhale'); close(scale(name, 0, 2), min); close(scale(name, 1000, 2), (min + max) / 2); close(scale(name, 2000, 2), max);
  }
  for (const name of ['exhale', 'nadi-exhale-left', 'nadi-exhale-right', 'ВЫДОХ']) {
    assert.equal(normalizeBreathPhase(name), 'exhale'); close(scale(name, 0, 1), max); close(scale(name, 500, 1), (min + max) / 2); close(scale(name, 1000, 1), min);
  }
  for (const name of ['hold-in', 'nadi-hold-left', 'nadi-hold-right', 'ЗАДЕРЖКА ПОСЛЕ ВДОХА']) for (const t of [0, 500, 10000]) close(scale(name, t, 1), max);
  for (const name of ['hold-out', 'Задержка после выдоха']) for (const t of [0, 500, 10000]) close(scale(name, t, 1), min);
  for (const name of ['recovery', 'silence', 'пауза', 'unknown']) close(scale(name, 0, 1), neutral);
  close(scale('inhale', -1, 1), min); close(scale('exhale', 5000, 1), min);
  assert.ok(Number.isFinite(scale('inhale', 0, 0)));
  for (const entry of flattenBreathSession(buildBreathStages(10))) {
    const action = normalizeBreathPhase(entry.phase.kind), cue = cuePhaseForKind(entry.phase.kind);
    if (['inhale', 'exhale', 'hold-in', 'hold-out'].includes(action)) assert.equal(cue, action);
  }
});

test('custom zero phases are skipped and each remaining phase matches voice and cue', () => {
  for (const config of [
    { inhale: 1, holdIn: 0, exhale: 2, holdOut: 0 },
    { inhale: 0, holdIn: 2, exhale: 0, holdOut: 1 },
    { inhale: 0, holdIn: 0, exhale: 1, holdOut: 0 },
  ]) {
    const entries = flattenBreathSession(buildCustomBreathStages({ ...config, mode: 'rounds', minutes: 1, rounds: 2 }));
    assert.ok(entries.every(e => e.phase.durationSec > 0));
    for (const entry of entries) {
      const action = normalizeBreathPhase(entry.phase.kind);
      assert.equal(cuePhaseForKind(entry.phase.kind), action);
      assert.equal(getBreathPhaseVoice(entry, true), action.startsWith('hold') ? 'hold' : action);
      const from = scale(entry.phase.kind, 0, entry.phase.durationSec), to = scale(entry.phase.kind, entry.phase.durationSec * 1000, entry.phase.durationSec);
      if (action === 'inhale') assert.ok(to > from);
      if (action === 'exhale') assert.ok(to < from);
      if (action === 'hold-in') close(from, max);
      if (action === 'hold-out') close(from, min);
    }
  }
  const stage = buildCustomBreathStages({ inhale: 1, holdIn: 0, exhale: 1, holdOut: 0, mode: 'rounds', minutes: 1, rounds: 1 })[0];
  stage.cycles[0].phases.push({ kind: 'hold-out', command: 'skip', durationSec: 0 });
  assert.deepEqual(flattenBreathSession([stage]).map(e => e.phase.kind), ['inhale', 'exhale']);
});

function environment() {
  const oldPerformance = globalThis.performance; let now = 0, id = 0;
  const intervals = new Map(), frames = new Map(), timeouts = new Map();
  globalThis.performance = { now: () => now, measure() {}, mark() {}, clearMarks() {}, clearMeasures() {} };
  globalThis.window = {
    addEventListener() {}, removeEventListener() {},
    setInterval: fn => { const n = ++id; intervals.set(n, fn); return n; }, clearInterval: n => intervals.delete(n),
    setTimeout: fn => { const n = ++id; timeouts.set(n, fn); return n; }, clearTimeout: n => timeouts.delete(n),
    requestAnimationFrame: fn => { const n = ++id; frames.set(n, fn); return n; }, cancelAnimationFrame: n => frames.delete(n),
  };
  globalThis.document = { hidden: false, addEventListener() {}, removeEventListener() {} };
  return {
    async step(ms, tick = true) {
      now += ms;
      await act(async () => { if (tick) [...intervals.values()].forEach(fn => fn()); const list = [...frames.values()]; frames.clear(); list.forEach(fn => fn(now)); });
      await act(async () => { const list = [...timeouts.values()]; timeouts.clear(); list.forEach(fn => fn()); });
    },
    cleanup() { globalThis.performance = oldPerformance; delete globalThis.window; delete globalThis.document; },
  };
}

test('custom sphere follows the active clock through pause, resume, short phases and rounds', async () => {
  const env = environment(); let root;
  try {
    const stages = buildCustomBreathStages({ inhale: 1, holdIn: 0, exhale: 2, holdOut: 1, mode: 'rounds', minutes: 1, rounds: 2 });
    await act(async () => { root = create(React.createElement(BreathPracticeScreen, { isCustom: true, stages, isVoiceEnabled: false, onChangeVoice() {}, isSoundEnabled: false, isVibrationEnabled: false, onComplete() {}, onExit() {} })); });
    const sphere = () => root.root.findAll(node => node.props.style?.scale && typeof node.props.style.scale.get === 'function')[0].props.style.scale.get();
    const command = label => root.root.findAllByType('span').some(span => span.children.includes(label));
    const button = label => root.root.findAllByType('button').find(item => item.children.includes(label) || item.findAllByType('span').some(span => span.children.includes(label)));
    close(sphere(), min); assert.ok(command('ВДОХ'));
    await env.step(500); close(sphere(), (min + max) / 2);
    await act(async () => button('Пауза').props.onClick());
    await env.step(10000); close(sphere(), (min + max) / 2);
    await act(async () => button('Продолжить').props.onClick());
    await env.step(500); close(sphere(), max); assert.ok(command('ВЫДОХ'));
    await env.step(1000); close(sphere(), (min + max) / 2);
    await env.step(1000); close(sphere(), min); assert.ok(command('ЗАДЕРЖКА ПОСЛЕ ВЫДОХА'));
    await env.step(1000); close(sphere(), min); assert.ok(command('ВДОХ'));
    await env.step(250); close(sphere(), min + (max - min) * 0.25);
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});

test('cocktail restarts exact phase endpoints after stage skip and back, including while paused', async () => {
  const env = environment(); let root;
  try {
    const template = buildBreathStages(10);
    const stages = [
      { ...template[0], cycles: [{ rounds: 2, phases: [{ kind: 'inhale', command: 'ВДОХ', durationSec: 1 }, { kind: 'exhale', command: 'ВЫДОХ', durationSec: 1 }] }] },
      { ...template[3], cycles: [{ rounds: 1, phases: [{ kind: 'nadi-hold-left', command: 'ЗАДЕРЖКА', durationSec: 1 }, { kind: 'nadi-exhale-right', command: 'ВЫДОХ', durationSec: 2 }] }] },
    ];
    await act(async () => { root = create(React.createElement(BreathPracticeScreen, { stages, isVoiceEnabled: false, onChangeVoice() {}, isSoundEnabled: false, isVibrationEnabled: false, onComplete() {}, onExit() {} })); });
    const start = async () => act(async () => root.root.findAllByType('button').find(b => b.children.includes('Начать сейчас')).props.onClick());
    const sphere = () => root.root.findAll(node => node.props.style?.scale && typeof node.props.style.scale.get === 'function')[0].props.style.scale.get();
    const button = label => root.root.findAllByType('button').find(item => item.children.includes(label) || item.findAllByType('span').some(span => span.children.includes(label)));
    await start(); close(sphere(), min);
    await env.step(1000); close(sphere(), max);
    await env.step(500); close(sphere(), (min + max) / 2);
    await act(async () => root.root.findByProps({ 'aria-label': 'Пропустить этап' }).props.onClick());
    await start(); close(sphere(), max);
    await env.step(1000); close(sphere(), max);
    await env.step(1000); close(sphere(), (min + max) / 2);
    await act(async () => button('Пауза').props.onClick());
    await act(async () => root.root.findByProps({ 'aria-label': 'Назад к этапу' }).props.onClick());
    await start(); close(sphere(), max);
    await act(async () => root.root.findByProps({ 'aria-label': 'Назад к этапу' }).props.onClick());
    await start(); close(sphere(), min);
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});


test('boundary sound cues follow the displayed phase and its sphere without firing on resume', async () => {
  const env = environment(); let root; const played = [];
  const original = breathCueEngine.play;
  breathCueEngine.play = phase => { played.push(phase); };
  try {
    const stages = buildCustomBreathStages({ inhale: 1, holdIn: 0, exhale: 1, holdOut: 1, mode: 'rounds', minutes: 1, rounds: 1 });
    await act(async () => { root = create(React.createElement(BreathPracticeScreen, { isCustom: true, stages, isVoiceEnabled: false, onChangeVoice() {}, isSoundEnabled: true, cueSettings: { value: { mode: 'sounds', preset: 'zen' }, onChange() {} }, isVibrationEnabled: false, onComplete() {}, onExit() {} })); });
    const sphere = () => root.root.findAll(node => node.props.style?.scale && typeof node.props.style.scale.get === 'function')[0].props.style.scale.get();
    const button = label => root.root.findAllByType('button').find(item => item.children.includes(label) || item.findAllByType('span').some(span => span.children.includes(label)));
    assert.deepEqual(played, ['inhale']); close(sphere(), min);
    await env.step(1000); assert.deepEqual(played, ['inhale', 'exhale']); close(sphere(), max);
    await env.step(500); close(sphere(), (min + max) / 2);
    await act(async () => button('Пауза').props.onClick());
    await act(async () => button('Продолжить').props.onClick());
    assert.deepEqual(played, ['inhale', 'exhale']);
    await env.step(500); assert.deepEqual(played, ['inhale', 'exhale', 'hold-out']); close(sphere(), min);
  } finally { if (root) await act(async () => root.unmount()); breathCueEngine.play = original; env.cleanup(); }
});
