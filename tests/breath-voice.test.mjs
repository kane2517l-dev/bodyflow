import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBreathStages, flattenBreathSession } from '../src/utils/breathwork.ts';
import { getBreathPhaseVoice, getBreathStageVoice, playBreathVoiceSequence, playBreathPhaseVoice, stopBreathVoice } from '../src/utils/breathVoiceAudio.ts';

const base = 'https://res.cloudinary.com/esaxqubt/video/upload/v1797279871/';
const phases = flattenBreathSession(buildBreathStages(15));

test('each stage and phase has an appropriate voice clip', () => {
  assert.deepEqual([...new Set(phases.map(p => getBreathStageVoice(p.stage.kind)))], [
    'stage-1-ujjayi', 'stage-2-kapalabhati-hold', 'stage-3-bhastrika-hold',
    'stage-4-nadi-shodhana', 'stage-5-bhramari', 'stage-6-antar-mauna',
  ]);
  assert.ok(phases.every(p => typeof getBreathPhaseVoice(p) === 'string'));
  for (const [kind, expected] of [['nadi-inhale-left', 'inhale-left'], ['nadi-exhale-right', 'exhale-right'], ['silence', 'silence'], ['kapalabhati', 'exhale-sharp']]) {
    assert.equal(getBreathPhaseVoice(phases.find(p => p.phase.kind === kind)), expected);
  }
});

test('all 24 clips use root-level Cloudinary URLs, including the supplied working URL', () => {
  const clips = [
    'practice-start', 'practice-pause', 'practice-resume', 'practice-finish',
    'stage-1-ujjayi', 'stage-2-kapalabhati-hold', 'stage-3-bhastrika-hold',
    'stage-4-nadi-shodhana', 'stage-5-bhramari', 'stage-6-antar-mauna',
    'inhale', 'inhale-deep', 'inhale-smooth', 'inhale-right', 'inhale-left',
    'exhale', 'exhale-long', 'exhale-sharp', 'exhale-right', 'exhale-left',
    'hold', 'hold-locks', 'hum', 'silence',
  ];
  const urls = [];
  globalThis.Audio = class {
    constructor(url) { urls.push(url); this.currentTime = 0; }
    setAttribute() {} pause() {}
    play() { return Promise.resolve(); }
  };
  try {
    for (const clip of clips) playBreathVoiceSequence([clip]);
    assert.equal(urls.length, 24);
    assert.deepEqual(urls, clips.map(clip => `${base}${clip}.mp3`));
    assert.equal(urls[2], 'https://res.cloudinary.com/esaxqubt/video/upload/v1797279871/practice-resume.mp3');
  } finally {
    stopBreathVoice();
    delete globalThis.Audio;
  }
});

test('intros remain sequential while only the latest phase is queued; cancellation prevents stale callbacks', () => {
  const instances = [];
  globalThis.Audio = class {
    constructor(url) { instances.push(this); this.src = url; this.currentTime = 0; }
    setAttribute() {} pause() { this.paused = true; }
    play() { this.paused = false; return Promise.resolve(); }
  };
  playBreathVoiceSequence(['practice-start', 'stage-1-ujjayi'], true);
  const first = instances[0];
  assert.equal(first.src, `${base}practice-start.mp3`);
  playBreathPhaseVoice('inhale');
  playBreathPhaseVoice('exhale');
  assert.equal(instances.length, 1);
  const stale = first.onended;
  first.onended();
  assert.equal(first.paused, true);
  const second = instances[1];
  assert.equal(second.src, `${base}stage-1-ujjayi.mp3`);
  second.onended();
  const third = instances[2];
  assert.equal(third.src, `${base}exhale.mp3`);
  playBreathVoiceSequence(['practice-pause']);
  assert.equal(third.paused, true);
  stale();
  assert.equal(instances.length, 4);
  stopBreathVoice();
  assert.equal(instances[3].paused, true);
  assert.equal(instances[3].currentTime, 0);
  delete globalThis.Audio;
});

test('media errors and autoplay rejections include the URL and reason', async () => {
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = (...args) => warnings.push(args);
  const error = new Error('autoplay blocked');
  let instance;
  globalThis.Audio = class {
    constructor(url) { instance = this; this.src = url; this.currentTime = 0; }
    setAttribute() {} pause() {}
    play() { return Promise.reject(error); }
  };
  try {
    playBreathVoiceSequence(['practice-start']);
    await Promise.resolve();
    assert.deepEqual(warnings[0], ['[breathVoice]', `${base}practice-start.mp3`, error]);
    playBreathVoiceSequence(['inhale']);
    const mediaError = { code: 4 };
    instance.error = mediaError;
    instance.onerror({ type: 'error' });
    assert.deepEqual(warnings[1], ['[breathVoice]', `${base}inhale.mp3`, mediaError]);
    await Promise.resolve();
    assert.equal(warnings.length, 2);
  } finally {
    stopBreathVoice();
    console.warn = originalWarn;
    delete globalThis.Audio;
  }
});

test('completion only runs after ended or an error, and cancellation invalidates it', async () => {
  let instance;
  let completions = 0;
  const warnings = [];
  const warn = console.warn;
  console.warn = (...args) => warnings.push(args);
  globalThis.Audio = class {
    constructor(url) { instance = this; this.src = url; this.currentTime = 0; }
    setAttribute() {} pause() { this.paused = true; }
    play() { return Promise.resolve(); }
  };
  try {
    playBreathVoiceSequence(['stage-1-ujjayi'], false, () => completions++);
    await Promise.resolve();
    assert.equal(completions, 0);
    instance.onended();
    await Promise.resolve();
    assert.equal(completions, 1);
    playBreathVoiceSequence(['stage-2-kapalabhati-hold'], false, () => completions++);
    const stale = instance.onended;
    stopBreathVoice();
    stale();
    await Promise.resolve();
    assert.equal(completions, 1);
    playBreathVoiceSequence(['stage-3-bhastrika-hold'], false, () => completions++);
    instance.error = { code: 4 };
    instance.onerror({ type: 'error' });
    await Promise.resolve();
    assert.equal(completions, 2);
    assert.equal(warnings[0][0], '[breathVoice]');
    assert.match(warnings[0][1], /stage-3-bhastrika-hold\.mp3$/);
  } finally {
    stopBreathVoice();
    console.warn = warn;
    delete globalThis.Audio;
  }
});
