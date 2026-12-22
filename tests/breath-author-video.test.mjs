import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import App from '../src/App.tsx';
import { BreathAuthorVideo } from '../src/components/BreathAuthorVideo.tsx';
import { BreathSetupScreen } from '../src/components/BreathSetupScreen.tsx';
import { ModeTabs } from '../src/components/ModeTabs.tsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
function setup() {
  const storage = new Map();
  const localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
  const handlers = new Map();
  globalThis.localStorage = localStorage;
  globalThis.window = { localStorage, scrollTo() {}, addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout, setInterval, clearInterval };
  globalThis.document = { documentElement: { classList: { add() {}, remove() {} }, style: {} }, addEventListener(type, fn) { if (!handlers.has(type)) handlers.set(type, new Set()); handlers.get(type).add(fn); }, removeEventListener(type, fn) { handlers.get(type)?.delete(fn); }, hidden: false, activeElement: null };
  const videos = [];
  const createNodeMock = element => {
    if (element.type === 'video') { const video = { currentTime: 20, pauses: 0, pause() { this.pauses++; } }; videos.push(video); return video; }
    if (element.type === 'button') return { focus() {} };
    return null;
  };
  return { videos, handlers, createNodeMock, cleanup() { delete globalThis.localStorage; delete globalThis.window; delete globalThis.document; } };
}

test('video has native inline controls and falls back from poster and both video sources', async () => {
  const env = setup(); let root;
  try {
    await act(async () => { root = create(React.createElement(BreathAuthorVideo, { onClose() {} }), { createNodeMock: env.createNodeMock }); });
    const video = () => root.root.findByType('video');
    assert.equal(video().props.controls, true);
    assert.equal(video().props.playsInline, true);
    assert.equal(video().props.preload, 'metadata');
    assert.notEqual(video().props.autoPlay, true);
    assert.equal(video().props.src, 'https://res.cloudinary.com/esaxqubt/video/upload/v1797964220/breath-intro.mp4');
    assert.match(video().props.poster, /so_1,q_auto,f_auto\/v1797964220\/breath-intro\.jpg$/);
    await act(async () => root.root.findByType('img').props.onError());
    assert.match(video().props.poster, /breath-intro-poster\.svg$/);
    await act(async () => video().props.onError());
    assert.match(video().props.src, /upload\/vc_h264,f_mp4\/v1797964220\/breath-intro\.mp4$/);
    assert.notEqual(video().props.autoPlay, true);
    await act(async () => video().props.onError());
    assert.match(root.root.findByProps({ role: 'status' }).findByType('p').children.join(''), /Видео пока недоступно/);
    assert.equal(video().props.className, 'hidden');
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
  assert.ok(env.videos[0].pauses >= 1);
  assert.equal(env.videos[0].currentTime, 0);
});

test('close and Escape remove video, pause and reset it; reopening starts clean', async () => {
  const env = setup(); let root;
  const props = { presetId: 10, isVoiceEnabled: true, isSoundEnabled: true, isVibrationEnabled: false, onChangePreset() {}, onChangeVoice() {}, onChangeSound() {}, onChangeVibration() {}, onStart() {}, onCustomRhythm() {} };
  try {
    await act(async () => { root = create(React.createElement(BreathSetupScreen, props), { createNodeMock: env.createNodeMock }); });
    const open = () => root.root.findAllByType('button').find(button => button.findAllByType('span').some(span => span.children.includes('Вступление от автора')));
    await act(async () => open().props.onClick());
    assert.equal(root.root.findByProps({ role: 'dialog' }).props['aria-modal'], 'true');
    await act(async () => root.root.findByProps({ 'aria-label': 'Закрыть видео' }).props.onClick());
    assert.equal(env.videos[0].pauses, 1); assert.equal(env.videos[0].currentTime, 0);
    await act(async () => open().props.onClick());
    assert.match(root.root.findByType('video').props.src, /upload\/v1797964220\/breath-intro\.mp4$/);
    await act(async () => { for (const fn of env.handlers.get('keydown') ?? []) fn({ key: 'Escape', preventDefault() {} }); });
    assert.equal(root.root.findAllByType('video').length, 0);
    assert.equal(env.videos[1].pauses, 1); assert.equal(env.videos[1].currentTime, 0);
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});

test('switching to custom rhythm, starting cocktail or leaving breath unmounts and stops video', async () => {
  for (const action of ['custom', 'cocktail', 'leave']) {
    const env = setup(); let root;
    try {
      await act(async () => { root = create(React.createElement(App), { createNodeMock: env.createNodeMock }); });
      await act(async () => root.root.findByType(ModeTabs).props.onChange('breath'));
      const setupScreen = () => root.root.findByType(BreathSetupScreen);
      await act(async () => setupScreen().findAllByType('button').find(button => button.findAllByType('span').some(span => span.children.includes('Вступление от автора'))).props.onClick());
      assert.equal(env.videos.length, 1);
      if (action === 'custom') await act(async () => setupScreen().props.onCustomRhythm());
      else if (action === 'cocktail') await act(async () => setupScreen().props.onStart());
      else await act(async () => root.root.findByType(ModeTabs).props.onChange('sos'));
      assert.equal(env.videos[0].pauses, 1);
      assert.equal(env.videos[0].currentTime, 0);
    } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
  }
});


test('native timeline is left untouched; playback errors require explicit retry', async () => {
  const env = setup(); let root;
  try {
    await act(async () => { root = create(React.createElement(BreathAuthorVideo, { onClose() {} }), { createNodeMock: env.createNodeMock }); });
    const video = () => root.root.findByType('video');
    const primarySrc = video().props.src;
    assert.equal(video().props.controls, true);
    assert.equal(video().props.onTimeUpdate, undefined);
    assert.equal(video().props.onDurationChange, undefined);
    assert.equal(video().props.onProgress, undefined);
    assert.equal(video().props.duration, undefined);
    assert.match(video().props.className, /aspect-\[9\/16\]/);
    await act(async () => video().props.onPlaying());
    env.videos[0].currentTime = 42;
    await act(async () => video().props.onError());
    assert.equal(video().props.src, primarySrc, 'no automatic source switch after playback starts');
    assert.equal(env.videos[0].currentTime, 0);
    assert.ok(root.root.findByProps({ role: 'status' }));
    const retry = root.root.findAllByType('button').find(button => button.children.includes('Попробовать другой источник'));
    await act(async () => retry.props.onClick());
    assert.match(video().props.src, /vc_h264,f_mp4/);
    assert.notEqual(video().props.autoPlay, true);
    assert.notEqual(video().props.className, 'hidden');
    await act(async () => video().props.onError());
    assert.equal(root.root.findAllByType('button').some(button => button.children.includes('Попробовать другой источник')), false);
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});
