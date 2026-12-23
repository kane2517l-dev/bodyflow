import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import { renderToStaticMarkup } from 'react-dom/server';
import { BreathCueSettings } from '../src/components/BreathCueSettings.tsx';
import { BreathSetupScreen } from '../src/components/BreathSetupScreen.tsx';
import { CustomBreathSetup } from '../src/components/CustomBreathSetup.tsx';
import { BreathPracticeScreen } from '../src/components/BreathPracticeScreen.tsx';
import { buildBreathStages } from '../src/utils/breathwork.ts';
import { createBreathCueEngine } from '../src/utils/breathCueAudio.ts';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const value = { mode: 'sounds', preset: 'wave' };
const music = { value: { enabled: true, baseVolume: 0.2 }, onChange() {} };
const cueSettings = { value, music, onChange() {} };

test('cue settings start collapsed with current mode, preset and music; expand and collapse', async () => {
  let root;
  try {
    await act(async () => { root = create(React.createElement(BreathCueSettings, cueSettings)); });
    const toggle = () => root.root.findByProps({ 'aria-expanded': false });
    assert.match(JSON.stringify(root.toJSON()), /Только звуки/);
    assert.match(JSON.stringify(root.toJSON()), /Волна/);
    assert.match(JSON.stringify(root.toJSON()), /Музыка.*вкл/);
    assert.equal(root.root.findAllByProps({ 'aria-label': 'Режим подсказок' }).length, 0);
    await act(async () => toggle().props.onClick());
    assert.ok(root.root.findByProps({ 'aria-label': 'Режим подсказок' }));
    assert.ok(root.root.findByProps({ 'aria-label': 'Звуковой пресет' }));
    assert.ok(root.root.findByProps({ role: 'switch' }));
    assert.ok(root.root.findAllByType('button').some(button => button.children.includes('Спокойный отдых')));
    await act(async () => root.root.findByProps({ 'aria-expanded': true }).props.onClick());
    assert.equal(root.root.findAllByProps({ 'aria-label': 'Режим подсказок' }).length, 0);
  } finally { if (root) await act(async () => root.unmount()); }
});

test('setup, custom setup and stage preparation use the same collapsed summary; start dock reserves layout space', () => {
  const setup = renderToStaticMarkup(React.createElement(BreathSetupScreen, { presetId: 10, isVoiceEnabled: false, isSoundEnabled: true, isVibrationEnabled: true, onChangePreset() {}, onChangeVoice() {}, onChangeSound() {}, onChangeVibration() {}, onStart() {}, cueSettings }));
  const custom = renderToStaticMarkup(React.createElement(CustomBreathSetup, { onBack() {}, onClose() {}, onStart() {}, cueSettings }));
  const practice = renderToStaticMarkup(React.createElement(BreathPracticeScreen, { stages: buildBreathStages(10), isVoiceEnabled: false, onChangeVoice() {}, isSoundEnabled: true, isVibrationEnabled: false, onComplete() {}, onExit() {}, cueSettings }));
  for (const html of [setup, custom, practice]) {
    assert.match(html, /aria-expanded="false"/);
    assert.match(html, /Только звуки.*Волна.*Музыка.*вкл/);
    assert.doesNotMatch(html, /aria-label="Проверить звуки"/);
  }
  assert.match(setup, /<\/main><footer class="sticky bottom-0/);
  assert.match(setup, /env\(safe-area-inset-bottom\)/);
  assert.match(setup, /Начать практику<\/button><\/footer>/);
  assert.match(custom, /<footer class="sticky bottom-0/);
});

test('phase output is louder, bounded and routed through compressor with smooth envelopes', () => {
  const oldWindow = globalThis.window;
  const gainNodes = []; const compressors = []; const oscillators = [];
  const param = () => ({ value: 0, calls: [], setValueAtTime(v) { this.value = v; this.calls.push(v); }, exponentialRampToValueAtTime(v) { this.calls.push(v); }, cancelAndHoldAtTime() {}, linearRampToValueAtTime(v) { this.calls.push(v); } });
  class Context {
    currentTime = 0; state = 'running'; sampleRate = 48000; destination = {};
    createDynamicsCompressor() { const node = { threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect(target) { this.target = target; } }; compressors.push(node); return node; }
    createGain() { const node = { gain: param(), connect(target) { this.target = target; }, disconnect() {} }; gainNodes.push(node); return node; }
    createOscillator() { const node = { frequency: param(), connect() {}, disconnect() {}, start() {}, stop(t) { this.stopAt = t; } }; oscillators.push(node); return node; }
    createBuffer() { return { getChannelData: () => new Float32Array(48000) }; }
    createBufferSource() { return { connect() {}, disconnect() {}, start() {}, stop() {} }; }
    createBiquadFilter() { return { frequency: param(), connect() {}, disconnect() {} }; }
    close() { return Promise.resolve(); }
  }
  globalThis.window = { AudioContext: Context };
  const engine = createBreathCueEngine();
  try {
    engine.unlock();
    assert.equal(compressors.length, 1);
    assert.equal(compressors[0].threshold.value, -10);
    assert.equal(compressors[0].ratio.value, 10);
    engine.play('inhale', 'bowls');
    assert.equal(gainNodes[0].target, compressors[0]);
    assert.equal(gainNodes[1].target, compressors[0]);
    assert.ok(gainNodes[0].gain.calls.includes(0.18));
    engine.play('exhale', 'wave');
    assert.ok(gainNodes[2].gain.calls.includes(0.12));
    assert.ok(gainNodes[3].gain.calls.includes(0.065));
    assert.equal(gainNodes[3].target, compressors[0]);
    engine.play('hold-out', 'zen');
    assert.ok(gainNodes[4].gain.calls.includes(0.14));
    assert.equal(oscillators[0].stopAt, 0.04, 'replacement fades the previous cue before stopping');
    assert.ok(gainNodes.every(node => node.gain.calls.every(n => n >= 0 && n <= 0.3)));
  } finally { engine.close(); globalThis.window = oldWindow; }
});

test('start control stays outside the scrollable content and works with settings expanded', async () => {
  let root; let starts = 0;
  try {
    await act(async () => { root = create(React.createElement(BreathSetupScreen, { presetId: 10, isVoiceEnabled: false, isSoundEnabled: true, isVibrationEnabled: true, onChangePreset() {}, onChangeVoice() {}, onChangeSound() {}, onChangeVibration() {}, onStart() { starts++; }, cueSettings })); });
    const summary = root.root.findByType(BreathCueSettings).findByProps({ 'aria-expanded': false });
    await act(async () => summary.props.onClick());
    const footer = root.root.findByType('footer');
    assert.match(footer.props.className, /sticky bottom-0/);
    assert.match(footer.props.className, /safe-area-inset-bottom/);
    const start = footer.findAllByType('button').find(button => button.children.includes('Начать практику'));
    await act(async () => start.props.onClick());
    assert.equal(starts, 1);
    assert.ok(root.root.findByProps({ 'aria-label': 'Проверить звуки' }));
  } finally { if (root) await act(async () => root.unmount()); }
});
