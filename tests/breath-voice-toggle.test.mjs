import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act, useState } from 'react';
import { create } from 'react-test-renderer';
import { BreathPracticeScreen } from '../src/components/BreathPracticeScreen.tsx';
import { BreathSetupScreen } from '../src/components/BreathSetupScreen.tsx';
import { buildBreathStages } from '../src/utils/breathwork.ts';
import { loadBreathVoiceEnabled, saveBreathVoiceEnabled, stopBreathVoice } from '../src/utils/breathVoiceAudio.ts';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function environment() {
  const audios = [];
  const vibration = [];
  let contextsClosed = 0;
  let oscillators = 0;
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { vibrate: pattern => vibration.push(pattern) } });
  const listeners = new Map();
  const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
  globalThis.window = {
    setTimeout, clearTimeout, setInterval, clearInterval,
    addEventListener() {}, removeEventListener() {},
    AudioContext: class {
      currentTime = 0; state = 'running'; destination = {};
      createOscillator() { oscillators++; return { frequency: param, connect() {}, start() {}, stop() {} }; }
      createGain() { return { gain: param, connect() {} }; }
      close() { contextsClosed++; return Promise.resolve(); }
    },
  };
  globalThis.document = {
    hidden: false,
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
  };
  globalThis.Audio = class {
    constructor(src) { this.src = src; this.currentTime = 0; audios.push(this); }
    setAttribute() {} play() { return Promise.resolve(); } pause() { this.paused = true; }
  };
  return {
    audios, vibration,
    get contextsClosed() { return contextsClosed; },
    get oscillators() { return oscillators; },
    cleanup() {
      stopBreathVoice();
      delete globalThis.Audio; delete globalThis.document; delete globalThis.window;
      if (descriptor) Object.defineProperty(globalThis, 'navigator', descriptor);
      else delete globalThis.navigator;
    },
  };
}

const findButton = (root, label) => root.root.findAllByType('button').find(button => button.props['aria-label'] === label);

test('mute during stage intro starts phase immediately; active toggling preserves timer and independent signals', async () => {
  const env = environment();
  const stage = buildBreathStages(10)[0];
  const stages = [{ ...stage, cycles: [{ rounds: 1, phases: [
    { kind: 'inhale', command: 'ВДОХ', durationSec: 0.8 },
    { kind: 'exhale', command: 'ВЫДОХ', durationSec: 2 },
  ] }] }];
  const values = [];
  function Harness() {
    const [voice, setVoice] = useState(true);
    const [setup, setSetup] = useState(false);
    const onChangeVoice = enabled => { values.push(enabled); setVoice(enabled); };
    return setup
      ? React.createElement(BreathSetupScreen, { presetId: 10, isVoiceEnabled: voice, isSoundEnabled: true, isVibrationEnabled: true, onChangePreset() {}, onChangeVoice, onChangeSound() {}, onChangeVibration() {}, onStart() {} })
      : React.createElement(BreathPracticeScreen, { presetId: 10, stages, isVoiceEnabled: voice, onChangeVoice, isSoundEnabled: true, isVibrationEnabled: true, onComplete() {}, onExit: () => setSetup(true) });
  }
  let root;
  try {
    await act(async () => { root = create(React.createElement(Harness)); });
    const initialIntro = env.audios[0];
    const stale = initialIntro.onended;
    const mute = findButton(root, 'Выключить голосовой гид');
    assert.equal(mute.props.title, 'Выключить голосовой гид');
    assert.equal(mute.props['aria-pressed'], true);
    await act(async () => mute.props.onClick());
    assert.equal(initialIntro.paused, true);
    assert.doesNotMatch(JSON.stringify(root.toJSON()), /Подготовка к этапу/);
    assert.equal(findButton(root, 'Включить голосовой гид').props['aria-pressed'], false);
    await act(async () => { stale(); await Promise.resolve(); });
    assert.equal(env.audios.length, 1);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 450)); });
    await act(async () => findButton(root, 'Включить голосовой гид').props.onClick());
    assert.equal(env.audios.length, 1, 'enabling must not replay the current phase');
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 550)); });
    assert.match(env.audios[1]?.src ?? '', /exhale-long\.mp3$/, 'phase changed without resetting the clock');
    assert.ok(env.oscillators > 0, 'independent phase bell still plays');
    assert.ok(env.vibration.length > 0, 'independent vibration still triggers');
    const closuresBefore = env.contextsClosed;
    await act(async () => findButton(root, 'Выключить голосовой гид').props.onClick());
    assert.equal(env.audios[1].paused, true);
    assert.equal(env.contextsClosed, closuresBefore, 'voice switch must not close the sound engine');
    assert.deepEqual(values, [false, true, false]);
    await act(async () => findButton(root, 'Завершить практику').props.onClick());
    const switches = root.root.findAllByType('button').filter(button => button.props.role === 'switch');
    assert.deepEqual(switches.map(button => button.props['aria-checked']), [false, true, true]);
  } finally {
    if (root) await act(async () => root.unmount());
    env.cleanup();
  }
});

test('muting during paused preparation cancels intro without resuming the timer', async () => {
  const env = environment();
  const stage = buildBreathStages(10)[0];
  const stages = [{ ...stage, cycles: [{ rounds: 1, phases: [{ kind: 'inhale', command: 'ВДОХ', durationSec: 0.15 }, { kind: 'exhale', command: 'ВЫДОХ', durationSec: 2 }] }] }];
  function Harness() {
    const [voice, setVoice] = useState(true);
    return React.createElement(BreathPracticeScreen, { presetId: 10, stages, isVoiceEnabled: voice, onChangeVoice: setVoice, isSoundEnabled: false, isVibrationEnabled: false, onComplete() {}, onExit() {} });
  }
  let root;
  try {
    await act(async () => { root = create(React.createElement(Harness)); });
    const pause = root.root.findAllByType('button').find(button => button.children.includes('Пауза'));
    await act(async () => pause.props.onClick());
    await act(async () => findButton(root, 'Выключить голосовой гид').props.onClick());
    assert.doesNotMatch(JSON.stringify(root.toJSON()), /Подготовка к этапу/);
    assert.match(JSON.stringify(root.toJSON()), /Продолжить/);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 300)); });
    assert.match(JSON.stringify(root.toJSON()), /ВДОХ/);
    assert.doesNotMatch(JSON.stringify(root.toJSON()), /ВЫДОХ/);
    assert.equal(env.audios.length, 1);
    assert.equal(env.audios[0].paused, true);
  } finally {
    if (root) await act(async () => root.unmount());
    env.cleanup();
  }
});

test('enabling during silent preparation does not replay its introduction', async () => {
  const env = environment();
  const stages = [buildBreathStages(10)[0]];
  function Harness() {
    const [voice, setVoice] = useState(false);
    return React.createElement(BreathPracticeScreen, { presetId: 10, stages, isVoiceEnabled: voice, onChangeVoice: setVoice, isSoundEnabled: false, isVibrationEnabled: false, onComplete() {}, onExit() {} });
  }
  let root;
  try {
    await act(async () => { root = create(React.createElement(Harness)); });
    await act(async () => findButton(root, 'Включить голосовой гид').props.onClick());
    assert.equal(env.audios.length, 0);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 1100)); });
    assert.equal(env.audios.length, 1);
    assert.match(env.audios[0].src, /inhale-smooth\.mp3$/);
  } finally {
    if (root) await act(async () => root.unmount());
    env.cleanup();
  }
});

test('breathing voice preference persists independently', () => {
  const storage = new Map();
  globalThis.window = { localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) } };
  try {
    saveBreathVoiceEnabled(false);
    assert.equal(loadBreathVoiceEnabled(), false);
    saveBreathVoiceEnabled(true);
    assert.equal(loadBreathVoiceEnabled(), true);
  } finally { delete globalThis.window; }
});
