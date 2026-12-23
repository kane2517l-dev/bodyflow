import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import { BreathCueSettings } from '../src/components/BreathCueSettings.tsx';
import { BREATH_MUSIC_STORAGE_KEY, getBreathMusicMultiplier, getBreathMusicBalanceLabel, loadBreathMusicPreferences, saveBreathMusicPreferences, createBreathMusicPlayer } from '../src/utils/music.ts';
import { setBreathAudioActivity } from '../src/utils/breathAudioActivity.ts';
import { playBreathVoiceSequence, stopBreathVoice } from '../src/utils/breathVoiceAudio.ts';
import { breathCueEngine, cuePhaseForKind } from '../src/utils/breathCueAudio.ts';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
function setup() {
  const store = new Map(); const intervals = new Map(); let timer = 0; const audios = []; const oscillators = [];
  const oldInterval = globalThis.setInterval, oldClear = globalThis.clearInterval;
  globalThis.setInterval = fn => { const id = ++timer; intervals.set(id, fn); return id; };
  globalThis.clearInterval = id => intervals.delete(id);
  const localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  class MockAudio {
    volume = 1; currentTime = 0; pauseCount = 0; plays = 0; duration = 2;
    constructor(src) { this.src = src; audios.push(this); }
    setAttribute() {} play() { this.plays++; return Promise.resolve(); } pause() { this.pauseCount++; }
  }
  const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
  class Context {
    currentTime = 0; state = 'running'; destination = {};
    createOscillator() { const osc = { frequency: param, connect() {}, disconnect() {}, start() {}, stop() {} }; oscillators.push(osc); return osc; }
    createGain() { return { gain: param, connect() {}, disconnect() {} }; }
    close() { this.state = 'closed'; return Promise.resolve(); }
  }
  globalThis.Audio = MockAudio;
  globalThis.window = { localStorage, AudioContext: Context, setTimeout, clearTimeout, setInterval, clearInterval };
  return { store, audios, oscillators, flush() { for (let i = 0; i < 10; i++) for (const fn of [...intervals.values()]) fn(); }, cleanup() { stopBreathVoice(); breathCueEngine.close(); setBreathAudioActivity('voice', false); setBreathAudioActivity('cue', false); delete globalThis.Audio; delete globalThis.window; globalThis.setInterval = oldInterval; globalThis.clearInterval = oldClear; } };
}

test('breath music mix matrix applies base multiplier and activity duck independently', () => {
  assert.equal(getBreathMusicMultiplier('silent'), 1);
  assert.equal(getBreathMusicMultiplier('sounds'), 0.75);
  assert.equal(getBreathMusicMultiplier('voice'), 0.45);
  assert.equal(getBreathMusicMultiplier('voice-sounds'), 0.4);
  assert.ok(getBreathMusicMultiplier('sounds', { cue: true, voice: false }) < 0.75);
  assert.ok(getBreathMusicMultiplier('voice', { cue: false, voice: true }) < 0.45);
  assert.ok(getBreathMusicMultiplier('voice-sounds', { cue: true, voice: true }) < getBreathMusicMultiplier('voice-sounds', { cue: false, voice: true }));
  assert.equal(getBreathMusicMultiplier('silent', { cue: true, voice: true }), 1);
  assert.equal(getBreathMusicBalanceLabel('silent'), 'Полная громкость');
  assert.equal(getBreathMusicBalanceLabel('sounds'), 'Автобаланс под звуки');
  assert.equal(getBreathMusicBalanceLabel('voice'), 'Автобаланс под голос');
});

test('music preference is separate, clamped, persisted and safe with invalid storage', () => {
  const env = setup();
  try {
    assert.deepEqual(loadBreathMusicPreferences(), { enabled: false, baseVolume: 0.2 });
    saveBreathMusicPreferences({ enabled: true, baseVolume: 0.65 });
    assert.deepEqual(loadBreathMusicPreferences(), { enabled: true, baseVolume: 0.65 });
    env.store.set(BREATH_MUSIC_STORAGE_KEY, JSON.stringify({ enabled: true, baseVolume: 9 }));
    assert.equal(loadBreathMusicPreferences().baseVolume, 1);
    env.store.set(BREATH_MUSIC_STORAGE_KEY, 'bad');
    assert.equal(loadBreathMusicPreferences().enabled, false);
    window.localStorage.setItem = () => { throw Error('blocked'); };
    window.localStorage.getItem = () => { throw Error('blocked'); };
    assert.doesNotThrow(() => saveBreathMusicPreferences({ enabled: true, baseVolume: 0.2 }));
    assert.equal(loadBreathMusicPreferences().enabled, false);
  } finally { env.cleanup(); }
});

test('player ramps gain around voice and phase events, pauses, resumes, and stops independently', async () => {
  const env = setup(); const player = createBreathMusicPlayer();
  try {
    player.configure({ enabled: true, baseVolume: 0.8 }, 'voice-sounds');
    player.start('music.mp3'); const music = env.audios[0];
    assert.equal(music.volume, 0);
    env.flush(); assert.ok(Math.abs(music.volume - 0.32) < 1e-8);
    playBreathVoiceSequence(['inhale']); const voice = env.audios[1];
    voice.onplaying(); env.flush(); assert.ok(Math.abs(music.volume - 0.208) < 1e-8);
    breathCueEngine.unlock(); breathCueEngine.play('inhale', 'zen'); env.flush();
    assert.ok(Math.abs(music.volume - 0.1664) < 1e-8);
    env.oscillators[0].onended(); env.flush(); assert.ok(Math.abs(music.volume - 0.208) < 1e-8);
    voice.onended(); env.flush(); assert.ok(Math.abs(music.volume - 0.32) < 1e-8);
    player.configure({ enabled: true, baseVolume: 0.8 }, 'sounds'); env.flush();
    assert.ok(Math.abs(music.volume - 0.6) < 1e-8);
    player.pause(); assert.equal(music.volume, 0); assert.ok(music.pauseCount > 0);
    const plays = music.plays;
    player.configure({ enabled: false, baseVolume: 0.8 }, 'silent');
    player.configure({ enabled: true, baseVolume: 0.8 }, 'silent');
    assert.equal(music.plays, plays, 'enabling while paused never resumes playback');
    player.resume(); env.flush(); assert.ok(Math.abs(music.volume - 0.8) < 1e-8);
    music.currentTime = 22; player.stop(); assert.equal(music.currentTime, 0);
    await Promise.resolve();
  } finally { player.dispose(); env.cleanup(); }
});

test('music settings appear beside cues and support rest phase preview', async () => {
  const env = setup(); let root; const changes = [];
  try {
    await act(async () => { root = create(React.createElement(BreathCueSettings, { value: { mode: 'sounds', preset: 'bowls' }, onChange() {}, music: { value: { enabled: true, baseVolume: 0.2 }, onChange: next => changes.push(next) } })); });
    await act(async () => root.root.findByProps({ 'aria-expanded': false }).props.onClick());
    const toggle = root.root.findByProps({ role: 'switch', 'aria-checked': true });
    await act(async () => toggle.props.onClick());
    assert.deepEqual(changes[0], { enabled: false, baseVolume: 0.2 });
    await act(async () => root.root.findByProps({ 'aria-label': 'Громкость фоновой музыки' }).props.onChange({ target: { value: '55' } }));
    assert.deepEqual(changes[1], { enabled: true, baseVolume: 0.55 });
    assert.equal(cuePhaseForKind('recovery'), 'rest');
    assert.ok(root.root.findAllByType('button').some(item => item.children.includes('Спокойный отдых')));
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});
