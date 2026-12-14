import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBreathStages, flattenBreathSession } from '../src/utils/breathwork.ts';
import { closeBreathAudio, playBreathBowl, playFinalBreathBowl, unlockBreathAudio } from '../src/utils/breathSound.ts';

test('Bhastrika has its own active phase for its two-tone rhythm', () => {
  const phases = flattenBreathSession(buildBreathStages(10));
  assert.ok(phases.some(({ stage, phase }) => stage.kind === 'bhastrika' && phase.kind === 'bhastrika'));
  assert.ok(phases.some(({ stage, phase }) => stage.kind === 'kapalabhati' && phase.kind === 'kapalabhati'));
});

test('session exit closes audio; natural completion closes it after the gong', () => {
  const previousWindow = globalThis.window;
  const contexts = [];
  const timers = new Map();
  let nextTimer = 1;
  class Node {
    frequency = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
    gain = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
    connect() {} start() {} stop() {}
  }
  class Context {
    currentTime = 0; state = 'running'; destination = {}; closed = false;
    constructor() { contexts.push(this); }
    createOscillator() { return new Node(); }
    createGain() { return new Node(); }
    close() { this.closed = true; return Promise.resolve(); }
  }
  globalThis.window = {
    AudioContext: Context,
    setTimeout(fn) { const id = nextTimer++; timers.set(id, fn); return id; },
    clearTimeout(id) { timers.delete(id); },
  };
  try {
    playBreathBowl();
    closeBreathAudio();
    assert.equal(contexts[0].closed, true);
    playFinalBreathBowl();
    assert.equal(contexts[1].closed, false);
    const closeGong = [...timers.values()][0];
    assert.equal(typeof closeGong, 'function');
    closeGong();
    assert.equal(contexts[1].closed, true);
    playFinalBreathBowl();
    unlockBreathAudio();
    assert.equal(contexts[2].closed, true, 'a new session cancels a previous final gong');
    closeBreathAudio();
  } finally {
    closeBreathAudio();
    globalThis.window = previousWindow;
  }
});
