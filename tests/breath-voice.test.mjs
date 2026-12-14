import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBreathStages, flattenBreathSession } from '../src/utils/breathwork.ts';
import { getBreathPhaseVoice, getBreathStageVoice, playBreathVoiceSequence, stopBreathVoice } from '../src/utils/breathVoiceAudio.ts';

test('each stage and phase has an appropriate voice clip', () => {
  const phases = flattenBreathSession(buildBreathStages(15));
  assert.deepEqual([...new Set(phases.map(p => getBreathStageVoice(p.stage.kind)))], [
    'stage-1-ujjayi', 'stage-2-kapalabhati-hold', 'stage-3-bhastrika-hold',
    'stage-4-nadi-shodhana', 'stage-5-bhramari', 'stage-6-antar-mauna',
  ]);
  assert.ok(phases.every(p => typeof getBreathPhaseVoice(p) === 'string'));
  for (const [kind, expected] of [['nadi-inhale-left', 'inhale-left'], ['nadi-exhale-right', 'exhale-right'], ['silence', 'silence'], ['kapalabhati', 'exhale-sharp']]) {
    assert.equal(getBreathPhaseVoice(phases.find(p => p.phase.kind === kind)), expected);
  }
});

test('voice queue is sequential and stale events cannot resume cancelled cues', async () => {
  const instances = [];
  globalThis.Audio = class {
    constructor() { instances.push(this); this.currentTime = 0; }
    setAttribute() {} removeAttribute() {} pause() { this.paused = true; }
    play() { this.paused = false; return Promise.resolve(); }
  };
  playBreathVoiceSequence(['practice-start', 'stage-1-ujjayi']);
  const player = instances[0];
  assert.match(player.src, /practice-start\.mp3$/);
  const stale = player.onended;
  player.onended();
  assert.match(player.src, /stage-1-ujjayi\.mp3$/);
  playBreathVoiceSequence(['inhale']);
  stale();
  assert.match(player.src, /inhale\.mp3$/);
  stopBreathVoice();
  assert.equal(player.paused, true);
  assert.equal(player.currentTime, 0);
  delete globalThis.Audio;
});
