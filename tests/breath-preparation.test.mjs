import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import { renderToStaticMarkup } from 'react-dom/server';
import { BreathIntroScreen } from '../src/components/BreathIntroScreen.tsx';
import { BreathPracticeScreen } from '../src/components/BreathPracticeScreen.tsx';
import { buildBreathStages } from '../src/utils/breathwork.ts';
import { stopBreathVoice } from '../src/utils/breathVoiceAudio.ts';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('intro includes themed covers and a responsive skip control', () => {
  const html = renderToStaticMarkup(React.createElement(BreathIntroScreen, { onSkip() {}, onExit() {} }));
  assert.match(html, /f_auto,q_auto,w_800\/breath-intro-cover-light\.jpg/);
  assert.match(html, /f_auto,q_auto,w_800\/breath-intro-cover-dark\.jpg/);
  assert.match(html, /dark:hidden/);
  assert.match(html, /dark:block/);
  assert.match(html, /overflow-y-auto/);
  assert.match(html, /Пропустить вступление/);
});

test('stage preparation waits for audio, pauses safely, and starts phases only after ended', async () => {
  const audios = [];
  const listeners = new Map();
  globalThis.window = Object.assign(globalThis.window ?? {}, {
    setTimeout, clearTimeout, setInterval, clearInterval,
    addEventListener() {}, removeEventListener() {},
  });
  globalThis.document = {
    hidden: false,
    addEventListener: (type, fn) => { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener: (type, fn) => listeners.get(type)?.delete(fn),
  };
  globalThis.Audio = class {
    constructor(url) { this.src = url; this.currentTime = 0; audios.push(this); }
    setAttribute() {} pause() { this.paused = true; } play() { return Promise.resolve(); }
  };
  const stages = buildBreathStages(10).slice(0, 2).map(stage => ({
    ...stage, cycles: [{ rounds: 1, phases: [{ kind: 'inhale', command: 'ВДОХ', durationSec: 3 }] }],
  }));
  let root;
  try {
    await act(async () => { root = create(React.createElement(BreathPracticeScreen, {
      presetId: 10, stages, isVoiceEnabled: true, isSoundEnabled: false, isVibrationEnabled: false,
      onComplete() {}, onExit() {},
    })); });
    assert.match(JSON.stringify(root.toJSON()), /Подготовка к этапу/);
    assert.match(audios[0].src, /stage-1-ujjayi\.mp3$/);
    await new Promise(resolve => setTimeout(resolve, 150));
    assert.equal(audios.length, 1, 'phase must not start while stage introduction plays');
    const stale = audios[0].onended;
    await act(async () => { globalThis.document.hidden = true; for (const fn of listeners.get('visibilitychange')) fn(); });
    assert.equal(audios[0].paused, true);
    await act(async () => { stale(); });
    assert.match(JSON.stringify(root.toJSON()), /Подготовка на паузе/);
    globalThis.document.hidden = false;
    const resume = root.root.findAllByType('button').find(b => b.children.includes('Продолжить'));
    await act(async () => { resume.props.onClick(); });
    assert.match(audios[1].src, /stage-1-ujjayi\.mp3$/);
    await act(async () => { audios[1].onended(); await Promise.resolve(); });
    assert.match(audios[2].src, /inhale-smooth\.mp3$/);
    assert.doesNotMatch(JSON.stringify(root.toJSON()), /Подготовка к этапу/);
    const skip = root.root.findAllByType('button').find(b => b.props['aria-label'] === 'Пропустить этап');
    await act(async () => { skip.props.onClick(); });
    assert.equal(audios[2].paused, true);
    assert.match(audios[3].src, /stage-2-kapalabhati-hold\.mp3$/);
    assert.match(JSON.stringify(root.toJSON()), /Подготовка к этапу/);
    await act(async () => { audios[3].onended(); await Promise.resolve(); });
    assert.match(audios[4].src, /inhale\.mp3$/);
  } finally {
    if (root) await act(async () => root.unmount());
    stopBreathVoice();
    delete globalThis.Audio;
    delete globalThis.window;
    delete globalThis.document;
  }
});
