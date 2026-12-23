import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import { BreathCueSettings } from '../src/components/BreathCueSettings.tsx';
import { BreathPracticeScreen } from '../src/components/BreathPracticeScreen.tsx';
import { buildCustomBreathStages } from '../src/utils/customBreath.ts';
import { BREATH_CUE_STORAGE_KEY, loadBreathCuePreferences, saveBreathCuePreferences, cueModeHasVoice, cueModeHasSound, cueModeFromFlags, cuePhaseForKind, createBreathCueEngine, breathCueEngine } from '../src/utils/breathCueAudio.ts';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
function environment() {
  const store = new Map(); const contexts = []; const osc = []; const sources = [];
  const storage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  const param = () => ({ calls: [], setValueAtTime(v, t) { this.calls.push(['set', v, t]); }, exponentialRampToValueAtTime(v, t) { this.calls.push(['ramp', v, t]); } });
  const node = () => ({ connect() {}, disconnect() {}, start() {}, stop() { this.stopped = true; } });
  class AudioContext {
    state = 'running'; currentTime = 0; sampleRate = 48000; destination = {}; closed = false;
    constructor() { contexts.push(this); }
    createOscillator() { const item = { ...node(), frequency: param() }; osc.push(item); return item; }
    createGain() { return { ...node(), gain: param() }; }
    createBuffer() { return { getChannelData: () => new Float32Array(48000) }; }
    createBufferSource() { const item = node(); sources.push(item); return item; }
    createBiquadFilter() { return { ...node(), frequency: param() }; }
    close() { this.closed = true; this.state = 'closed'; return Promise.resolve(); }
    resume() { this.state = 'running'; return Promise.resolve(); }
  }
  globalThis.window = { localStorage: storage, AudioContext, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener() {}, removeEventListener() {} };
  globalThis.document = { hidden: false, addEventListener() {}, removeEventListener() {} };
  return { store, contexts, osc, sources, cleanup() { breathCueEngine.close(); delete globalThis.window; delete globalThis.document; } };
}

test('four cue modes and preferences survive storage and tolerate invalid or blocked storage', () => {
  const env = environment();
  try {
    assert.deepEqual(loadBreathCuePreferences(false), { mode: 'sounds', preset: 'bowls' });
    for (const mode of ['voice-sounds', 'sounds', 'voice', 'silent']) {
      assert.equal(cueModeFromFlags(cueModeHasVoice(mode), cueModeHasSound(mode)), mode);
      saveBreathCuePreferences({ mode, preset: 'wave' });
      assert.deepEqual(loadBreathCuePreferences(), { mode, preset: 'wave' });
    }
    env.store.set(BREATH_CUE_STORAGE_KEY, '{bad');
    assert.deepEqual(loadBreathCuePreferences(), { mode: 'voice-sounds', preset: 'bowls' });
    env.store.set(BREATH_CUE_STORAGE_KEY, JSON.stringify({ mode: 'bad', preset: 'bad' }));
    assert.deepEqual(loadBreathCuePreferences(false), { mode: 'sounds', preset: 'bowls' });
    window.localStorage.getItem = () => { throw Error('blocked'); };
    window.localStorage.setItem = () => { throw Error('blocked'); };
    assert.doesNotThrow(() => saveBreathCuePreferences({ mode: 'silent', preset: 'zen' }));
    assert.equal(loadBreathCuePreferences().mode, 'voice-sounds');
  } finally { env.cleanup(); }
});

test('four phases have distinct pitch shapes, presets and gesture-only initialization; stop and close release nodes', () => {
  const env = environment(); const engine = createBreathCueEngine();
  try {
    engine.play('inhale', 'bowls'); assert.equal(env.contexts.length, 0);
    engine.unlock(); assert.equal(env.contexts.length, 1);
    const pitches = {};
    for (const phase of ['inhale', 'hold-in', 'exhale', 'hold-out']) {
      const n = env.osc.length; engine.play(phase, 'bowls');
      pitches[phase] = env.osc[n].frequency.calls.map(x => x[1]);
      assert.equal(env.osc.length - n, 2, 'bowl has a resonant partial');
    }
    assert.ok(pitches.inhale[1] > pitches.inhale[0]);
    assert.equal(pitches['hold-in'][1], pitches['hold-in'][0]);
    assert.ok(pitches.exhale[1] < pitches.exhale[0]);
    assert.ok(pitches['hold-out'][0] < pitches['hold-in'][0]);
    engine.play('inhale', 'wave'); assert.equal(env.sources.length, 1);
    const last = env.osc.length; engine.play('hold-out', 'zen'); assert.equal(env.osc.length, last + 1);
    assert.equal(cuePhaseForKind('nadi-hold-left'), 'hold-in');
    assert.equal(cuePhaseForKind('nadi-exhale-right'), 'exhale');
    assert.equal(cuePhaseForKind('silence'), null);
    engine.stop(); assert.equal(env.osc.at(-1).stopped, true);
    engine.close(); assert.equal(env.contexts[0].closed, true);
  } finally { engine.close(); env.cleanup(); }
});

test('mode and preset controls preview each phase without changing selection and clean up audio', async () => {
  const env = environment(); let root; const changes = [];
  try {
    await act(async () => { root = create(React.createElement(BreathCueSettings, { value: { mode: 'sounds', preset: 'zen' }, onChange: value => changes.push(value) })); });
    const expand = root.root.findByProps({ 'aria-expanded': false });
    await act(async () => expand.props.onClick());
    const button = name => root.root.findAllByType('button').find(item => item.children.includes(name));
    await act(async () => button('Тишина').props.onClick());
    await act(async () => button('Волна').props.onClick());
    assert.deepEqual(changes, [{ mode: 'silent', preset: 'zen' }, { mode: 'sounds', preset: 'wave' }]);
    for (const name of ['Вдох', 'Задержка вдох', 'Выдох', 'Задержка выдох']) await act(async () => button(name).props.onClick());
    assert.equal(env.osc.length, 4);
    await act(async () => root.unmount()); root = null;
    assert.equal(env.contexts[0].closed, true);
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});

test('sound-only custom practice starts phase cue without voice and stops on pause and exit', async () => {
  const env = environment(); let root;
  let voices = 0;
  globalThis.Audio = class { constructor() { voices++; } play() { return Promise.resolve(); } pause() {} setAttribute() {} };
  try {
    breathCueEngine.unlock();
    const stages = buildCustomBreathStages({ inhale: 5, holdIn: 5, exhale: 5, holdOut: 5, mode: 'rounds', minutes: 5, rounds: 1 });
    await act(async () => { root = create(React.createElement(BreathPracticeScreen, { isCustom: true, stages, isVoiceEnabled: false, onChangeVoice() {}, isSoundEnabled: true, cueSettings: { value: { mode: 'sounds', preset: 'zen' }, onChange() {} }, isVibrationEnabled: false, onComplete() {}, onExit() {} })); });
    assert.equal(voices, 0);
    assert.ok(env.osc.length >= 1, 'first phase cue plays');
    const button = label => root.root.findAllByType('button').find(item => item.children.includes(label) || item.findAllByType('span').some(span => span.children.includes(label)));
    await act(async () => button('Пауза').props.onClick());
    assert.equal(env.contexts[0].closed, true);
    await act(async () => button('Продолжить').props.onClick());
    assert.ok(env.contexts.length >= 2);
    const cueContext = env.contexts.at(-1);
    await act(async () => root.root.findByProps({ 'aria-label': 'Завершить практику' }).props.onClick());
    assert.equal(cueContext.closed, true);
  } finally { if (root) await act(async () => root.unmount()); delete globalThis.Audio; env.cleanup(); }
});

test('app shares persisted cue settings between breath setup and custom rhythm', async () => {
  const env = environment(); let root;
  window.scrollTo = () => {};
  document.documentElement = { classList: { add() {}, remove() {} }, style: {} };
  const { default: App } = await import('../src/App.tsx');
  const { ModeTabs } = await import('../src/components/ModeTabs.tsx');
  const { BreathSetupScreen } = await import('../src/components/BreathSetupScreen.tsx');
  const { CustomBreathSetup } = await import('../src/components/CustomBreathSetup.tsx');
  const music = [];
  globalThis.Audio = class { volume = 1; currentTime = 0; constructor(url) { this.src = url; music.push(this); } setAttribute() {} play() { this.played = true; return Promise.resolve(); } pause() { this.paused = true; } };
  try {
    await act(async () => { root = create(React.createElement(App)); });
    await act(async () => root.root.findByType(ModeTabs).props.onChange('breath'));
    const setup = () => root.root.findByType(BreathSetupScreen);
    await act(async () => setup().props.cueSettings.onChange({ mode: 'sounds', preset: 'wave' }));
    assert.equal(setup().props.isVoiceEnabled, false);
    assert.equal(setup().props.isSoundEnabled, true);
    assert.deepEqual(JSON.parse(env.store.get(BREATH_CUE_STORAGE_KEY)), { mode: 'sounds', preset: 'wave' });
    await act(async () => setup().props.onCustomRhythm());
    assert.deepEqual(root.root.findByType(CustomBreathSetup).props.cueSettings.value, { mode: 'sounds', preset: 'wave' });
    await act(async () => root.root.findByType(CustomBreathSetup).props.cueSettings.onChange({ mode: 'silent', preset: 'zen' }));
    await act(async () => root.root.findByType(CustomBreathSetup).props.onBack());
    assert.equal(setup().props.isVoiceEnabled, false);
    assert.equal(setup().props.isSoundEnabled, false);
    assert.deepEqual(loadBreathCuePreferences(), { mode: 'silent', preset: 'zen' });
    await act(async () => setup().props.cueSettings.music.onChange({ enabled: true, baseVolume: 0.3 }));
    await act(async () => setup().props.onCustomRhythm());
    assert.deepEqual(root.root.findByType(CustomBreathSetup).props.cueSettings.music.value, { enabled: true, baseVolume: 0.3 });
    await act(async () => root.root.findByType(CustomBreathSetup).props.onStart({ inhale: 5, holdIn: 5, exhale: 5, holdOut: 5, mode: 'rounds', minutes: 5, rounds: 1 }));
    assert.equal(music.length, 1);
    assert.equal(music[0].played, true);
    assert.equal(root.root.findByType(BreathPracticeScreen).props.cueSettings.music.value.enabled, true);
    await act(async () => root.root.findByType(BreathPracticeScreen).props.onExit());
    assert.equal(music[0].paused, true);
  } finally { if (root) await act(async () => root.unmount()); delete globalThis.Audio; env.cleanup(); }
});

test('practice pauses, resumes, and stops its own music with the timer', async () => {
  const env = environment(); let root;
  const actions = [];
  const player = { pause() { actions.push('pause'); }, resume() { actions.push('resume'); }, stop() { actions.push('stop'); } };
  try {
    const stages = buildCustomBreathStages({ inhale: 5, holdIn: 5, exhale: 5, holdOut: 5, mode: 'rounds', minutes: 5, rounds: 1 });
    await act(async () => { root = create(React.createElement(BreathPracticeScreen, { isCustom: true, stages, isVoiceEnabled: false, onChangeVoice() {}, isSoundEnabled: false, musicPlayer: player, isVibrationEnabled: false, onComplete() {}, onExit() {} })); });
    const button = label => root.root.findAllByType('button').find(item => item.children.includes(label) || item.findAllByType('span').some(span => span.children.includes(label)));
    await act(async () => button('Пауза').props.onClick());
    await act(async () => button('Продолжить').props.onClick());
    await act(async () => root.root.findByProps({ 'aria-label': 'Завершить практику' }).props.onClick());
    assert.deepEqual(actions.slice(0, 3), ['pause', 'resume', 'stop']);
    await act(async () => root.unmount()); root = null;
    assert.equal(actions.at(-1), 'stop');
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});

test('natural completion stops breath music', async () => {
  const env = environment(); let root; let stopped = 0; let completed = 0;
  const base = buildCustomBreathStages({ inhale: 1, holdIn: 0, exhale: 0, holdOut: 0, mode: 'rounds', minutes: 1, rounds: 1 })[0];
  const stages = [{ ...base, cycles: [{ rounds: 1, phases: [{ kind: 'inhale', command: 'ВДОХ', durationSec: 0.01 }] }] }];
  try {
    await act(async () => { root = create(React.createElement(BreathPracticeScreen, { isCustom: true, stages, isVoiceEnabled: false, onChangeVoice() {}, isSoundEnabled: false, musicPlayer: { pause() {}, resume() {}, stop() { stopped++; } }, isVibrationEnabled: false, onComplete() { completed++; }, onExit() {} })); });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 250)); });
    assert.equal(completed, 1);
    assert.ok(stopped >= 1);
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});
