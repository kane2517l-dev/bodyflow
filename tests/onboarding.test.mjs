import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import App from '../src/App.tsx';
import { hasSeenOnboarding, markOnboardingSeen, ONBOARDING_KEY } from '../src/components/OnboardingSheet.tsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function createEnvironment() {
  const storage = new Map();
  const localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
  const listeners = new Map();
  globalThis.localStorage = localStorage;
  globalThis.window = { localStorage, scrollTo() {}, addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout, setInterval, clearInterval };
  globalThis.document = {
    documentElement: { classList: { add() {}, remove() {} }, style: {} }, body: { style: { overflow: '' } }, hidden: false,
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
  };
  return { storage, listeners, cleanup() { delete globalThis.window; delete globalThis.document; delete globalThis.localStorage; } };
}
const button = (root, label) => root.root.findAllByType('button').find(item => item.children.includes(label));
const dialog = root => root.root.findByProps({ 'aria-labelledby': 'onboarding-title' });

test('first visit presents three steps, saves completion and reopens from step one', async () => {
  const env = createEnvironment();
  let root;
  try {
    await act(async () => { root = create(React.createElement(App)); });
    assert.equal(dialog(root).props['aria-modal'], 'true');
    assert.match(JSON.stringify(dialog(root).findByProps({ id: 'onboarding-title' }).children), /Карта тела/);
    assert.ok(dialog(root).findByProps({ 'aria-label': 'Шаг 1 из 3' }));
    assert.equal(document.body.style.overflow, 'hidden');
    await act(async () => button(root, 'Далее').props.onClick());
    assert.match(JSON.stringify(dialog(root).findByProps({ id: 'onboarding-title' }).children), /Режимы и быстрые сценарии/);
    assert.ok(dialog(root).findByProps({ 'aria-label': 'Шаг 2 из 3' }));
    const back = root.root.findAllByType('button').find(item => item.children.includes('Назад') && item.findAllByType('svg').length > 0);
    await act(async () => back.props.onClick());
    assert.ok(dialog(root).findByProps({ 'aria-label': 'Шаг 1 из 3' }));
    await act(async () => button(root, 'Далее').props.onClick());
    await act(async () => button(root, 'Далее').props.onClick());
    assert.ok(dialog(root).findByProps({ 'aria-label': 'Шаг 3 из 3' }));
    await act(async () => button(root, 'Понятно').props.onClick());
    assert.equal(env.storage.get(ONBOARDING_KEY), 'true');
    assert.equal(root.root.findAllByProps({ 'aria-labelledby': 'onboarding-title' }).length, 0);
    assert.equal(document.body.style.overflow, '');
    const help = root.root.findByProps({ 'aria-label': 'Как пользоваться приложением' });
    assert.equal(help.props.title, 'Как пользоваться');
    await act(async () => help.props.onClick());
    assert.ok(dialog(root).findByProps({ 'aria-label': 'Шаг 1 из 3' }));
    await act(async () => root.root.findByProps({ 'aria-label': 'Закрыть обучение' }).props.onClick());
    await act(async () => root.unmount()); root = undefined;
    await act(async () => { root = create(React.createElement(App)); });
    assert.equal(root.root.findAllByProps({ 'aria-labelledby': 'onboarding-title' }).length, 0);
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});

test('skip and Escape mark onboarding seen without leaking the overlay', async () => {
  const env = createEnvironment();
  let root;
  try {
    await act(async () => { root = create(React.createElement(App)); });
    await act(async () => button(root, 'Пропустить').props.onClick());
    assert.equal(env.storage.get(ONBOARDING_KEY), 'true');
    await act(async () => root.root.findByProps({ 'aria-label': 'Как пользоваться приложением' }).props.onClick());
    const event = { key: 'Escape', preventDefault() {}, stopPropagation() {} };
    await act(async () => { for (const listener of env.listeners.get('keydown') ?? []) listener(event); });
    assert.equal(root.root.findAllByProps({ 'aria-labelledby': 'onboarding-title' }).length, 0);
    assert.equal(document.body.style.overflow, '');
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});

test('unavailable localStorage does not prevent using onboarding', () => {
  globalThis.window = { get localStorage() { throw new Error('blocked'); } };
  try { assert.equal(hasSeenOnboarding(), false); assert.doesNotThrow(markOnboardingSeen); }
  finally { delete globalThis.window; }
});
