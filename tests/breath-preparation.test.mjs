import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import { renderToStaticMarkup } from 'react-dom/server';
import { BreathIntroScreen } from '../src/components/BreathIntroScreen.tsx';
import { BreathPracticeScreen } from '../src/components/BreathPracticeScreen.tsx';
import { buildBreathStages } from '../src/utils/breathwork.ts';
import { getBreathPreparationImages } from '../src/utils/breathPreparationImages.ts';
import { stopBreathVoice } from '../src/utils/breathVoiceAudio.ts';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('intro includes themed covers and a responsive skip control', () => {
  const html = renderToStaticMarkup(React.createElement(BreathIntroScreen, { onSkip() {}, onExit() {} }));
  assert.match(html, /f_auto,q_auto,w_900\/breath-intro-cover-light\.jpg/);
  assert.match(html, /f_auto,q_auto,w_900\/breath-intro-cover-dark\.jpg/);
  assert.match(html, /dark:hidden/);
  assert.match(html, /dark:block/);
  assert.match(html, /overflow-y-auto/);
  assert.match(html, /Пропустить вступление/);
});

test('preparation renders both theme illustrations and quick start for all six stages', () => {
  const names = ['stage-1-ujjayi', 'stage-2-kapalabhati-hold', 'stage-3-bhastrika-hold', 'stage-4-nadi-shodhana', 'stage-5-bhramari', 'stage-6-antar-mauna'];
  for (const [index, stage] of buildBreathStages(10).entries()) {
    const cover = getBreathPreparationImages(stage.kind);
    assert.equal(cover.light, `https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_900/${names[index]}-light.jpg`);
    assert.equal(cover.dark, `https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_900/${names[index]}-dark.jpg`);
    const html = renderToStaticMarkup(React.createElement(BreathPracticeScreen, {
      presetId: 10, stages: [stage], isVoiceEnabled: true, isSoundEnabled: false, isVibrationEnabled: false,
      onComplete() {}, onExit() {},
    }));
    assert.ok(html.includes(cover.light));
    assert.ok(html.includes(cover.dark));
    assert.ok(!html.includes(stage.imageLight));
    assert.ok(!html.includes(stage.imageDark));
    assert.match(html, /dark:hidden/);
    assert.match(html, /dark:block/);
    assert.match(html, /object-cover/);
    assert.match(html, /aspect-\[4\/3\]/);
    assert.match(html, /duration-300/);
    assert.match(html, /Начать сейчас/);
    assert.match(html, /Открыть иллюстрацию/);
  }
});

test('stage preparation waits for audio, pauses safely, and starts phases only after ended', async () => {
  const audios = [];
  const preloads = [];
  globalThis.Image = class { set src(value) { preloads.push(value); } };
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
    assert.deepEqual(preloads, Object.values(getBreathPreparationImages(stages[1].kind)));
    assert.deepEqual(root.root.findAllByType('img').map(img => img.props.src), Object.values(getBreathPreparationImages(stages[0].kind)));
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
    assert.ok(root.root.findAllByType('button').some(button => button.children.includes('Схема этапа')));
    const skip = root.root.findAllByType('button').find(b => b.props['aria-label'] === 'Пропустить этап');
    await act(async () => { skip.props.onClick(); });
    assert.equal(audios[2].paused, true);
    assert.match(audios[3].src, /stage-2-kapalabhati-hold\.mp3$/);
    assert.match(JSON.stringify(root.toJSON()), /Подготовка к этапу/);
    assert.deepEqual(root.root.findAllByType('img').map(img => img.props.src), Object.values(getBreathPreparationImages(stages[1].kind)));
    const stageIntroEnded = audios[3].onended;
    const startNow = root.root.findAllByType('button').find(button => button.children.includes('Начать сейчас'));
    await act(async () => { startNow.props.onClick(); });
    assert.equal(audios[3].paused, true);
    assert.match(audios[4].src, /inhale\.mp3$/);
    await act(async () => { stageIntroEnded(); await Promise.resolve(); });
    assert.equal(audios.length, 5, 'an obsolete intro callback must not start another phase');
    assert.doesNotMatch(JSON.stringify(root.toJSON()), /Подготовка к этапу/);
  } finally {
    if (root) await act(async () => root.unmount());
    stopBreathVoice();
    delete globalThis.Audio;
    delete globalThis.Image;
    delete globalThis.window;
    delete globalThis.document;
  }
});
