import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import { BreathAuthorVideo } from '../src/components/BreathAuthorVideo.tsx';
import { BreathThemedCover } from '../src/components/BreathThemedCover.tsx';
import { playBreathVoiceSequence, stopBreathVoice } from '../src/utils/breathVoiceAudio.ts';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
function fakeEnvironment() {
  const oldSet = globalThis.setTimeout, oldClear = globalThis.clearTimeout;
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  let next = 0; const timers = new Map();
  globalThis.setTimeout = fn => { const id = ++next; timers.set(id, fn); return id; };
  globalThis.clearTimeout = id => timers.delete(id);
  globalThis.document = { activeElement: null, addEventListener() {}, removeEventListener() {} };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine: false } });
  return { timers, run() { const list = [...timers.values()]; timers.clear(); list.forEach(fn => fn()); }, cleanup() { globalThis.setTimeout = oldSet; globalThis.clearTimeout = oldClear; delete globalThis.document; if (descriptor) Object.defineProperty(globalThis, 'navigator', descriptor); else delete globalThis.navigator; } };
}

test('video timeout tries fallback then lets the user continue without video', async () => {
  const env = fakeEnvironment(); let root, closed = 0;
  try {
    await act(async () => { root = create(React.createElement(BreathAuthorVideo, { onClose() { closed++; } }), { createNodeMock: node => node.type === 'video' ? { pause() {}, currentTime: 0 } : null }); });
    const video = () => root.root.findByType('video');
    await act(async () => env.run());
    assert.match(video().props.src, /vc_h264,f_mp4/);
    await act(async () => env.run());
    assert.match(root.root.findByProps({ role: 'status' }).findByType('p').children.join(''), /Нет соединения/);
    await act(async () => root.root.findAllByType('button').find(button => button.children.includes('Продолжить без видео')).props.onClick());
    assert.equal(closed, 1);
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});

test('metadata cancels timeout; an interrupted playing video never switches source automatically', async () => {
  const env = fakeEnvironment(); let root;
  try {
    await act(async () => { root = create(React.createElement(BreathAuthorVideo, { onClose() {} }), { createNodeMock: node => node.type === 'video' ? { pause() {}, currentTime: 0 } : null }); });
    const video = () => root.root.findByType('video');
    const source = video().props.src;
    await act(async () => video().props.onLoadedMetadata());
    assert.equal(env.timers.size, 0);
    await act(async () => video().props.onPlaying());
    await act(async () => video().props.onWaiting());
    await act(async () => env.run());
    assert.equal(video().props.src, source);
    assert.ok(root.root.findByProps({ role: 'status' }));
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});

test('missing remote illustration provides a local text fallback', async () => {
  const env = fakeEnvironment(); let root;
  try {
    await act(async () => { root = create(React.createElement(BreathThemedCover, { light: 'a', dark: 'b', alt: 'техника' })); });
    await act(async () => root.root.findAllByType('img')[0].props.onError());
    assert.ok(root.root.findAllByType('span').some(span => span.children.includes('Иллюстрация недоступна. Проверьте соединение.')));
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});

test('offline breathing narration immediately releases completion callbacks', async () => {
  const env = fakeEnvironment(); let completed = false, created = 0;
  globalThis.Audio = class { constructor() { created++; } };
  try {
    playBreathVoiceSequence(['practice-start'], false, () => { completed = true; });
    await Promise.resolve();
    assert.equal(created, 0); assert.equal(completed, true); assert.equal(env.timers.size, 0);
  } finally { stopBreathVoice(); delete globalThis.Audio; env.cleanup(); }
});
