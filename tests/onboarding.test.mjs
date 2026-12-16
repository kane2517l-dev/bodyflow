import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import App from '../src/App.tsx';
import { BodyMap } from '../src/components/BodyMap.tsx';
import { hasSeenOnboarding, markOnboardingSeen, ONBOARDING_KEY } from '../src/components/OnboardingSheet.tsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function createEnvironment() {
  const storage = new Map();
  const localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
  const listeners = new Map();
  const targetQueries = [];
  const target = { getBoundingClientRect: () => ({ top: 150, left: 20, width: 240, height: 220 }) };
  globalThis.localStorage = localStorage;
  globalThis.window = { localStorage, scrollTo() {}, scrollBy() {}, innerHeight: 700, addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout, setInterval, clearInterval };
  globalThis.document = {
    documentElement: { classList: { add() {}, remove() {} }, style: {} }, body: { style: { overflow: '' } }, hidden: false,
    querySelector(selector) { targetQueries.push(selector); return target; },
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
  };
  return { storage, listeners, targetQueries, cleanup() { delete globalThis.window; delete globalThis.document; delete globalThis.localStorage; } };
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
    assert.equal(env.targetQueries.at(-1), '[data-tour="body"]');
    assert.equal(root.root.findByType(BodyMap).props.tourStep, 0);
    assert.ok(root.root.findAllByProps({ className: 'tour-glow pointer-events-none fixed rounded-2xl' }).length);
    await act(async () => button(root, 'Далее').props.onClick());
    assert.match(JSON.stringify(dialog(root).findByProps({ id: 'onboarding-title' }).children), /4 режима под задачу/);
    assert.ok(dialog(root).findByProps({ 'aria-label': 'Шаг 2 из 3' }));
    assert.equal(env.targetQueries.at(-1), '[data-tour="modes"]');
    const back = root.root.findAllByType('button').find(item => item.children.includes('Назад') && item.findAllByType('svg').length > 0);
    await act(async () => back.props.onClick());
    assert.ok(dialog(root).findByProps({ 'aria-label': 'Шаг 1 из 3' }));
    await act(async () => button(root, 'Далее').props.onClick());
    await act(async () => button(root, 'Далее').props.onClick());
    assert.ok(dialog(root).findByProps({ 'aria-label': 'Шаг 3 из 3' }));
    assert.equal(env.targetQueries.at(-1), '[data-tour="scenarios"]');
    assert.equal(root.root.findByType(BodyMap).props.tourStep, 2);
    await act(async () => button(root, 'Начать').props.onClick());
    assert.equal(root.root.findByType(BodyMap).props.tourStep, null);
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

test('help preserves the selected zone and restores its reset action after the guide', async () => {
  const env = createEnvironment();
  env.storage.set(ONBOARDING_KEY, 'true');
  let root;
  try {
    await act(async () => { root = create(React.createElement(App)); });
    const map = () => root.root.findByType(BodyMap);
    const zone = map().findAllByProps({ 'aria-label': 'Выбрать зону: Шея' }).find(node => node.type === 'button');
    await act(async () => zone.props.onClick());
    const selected = map().props.selectedZoneId;
    await act(async () => root.root.findByProps({ 'aria-label': 'Закрыть панель выбора' }).props.onClick());
    await act(async () => root.root.findByProps({ 'aria-label': 'Как пользоваться приложением' }).props.onClick());
    await act(async () => button(root, 'Далее').props.onClick());
    await act(async () => button(root, 'Далее').props.onClick());
    assert.equal(map().props.selectedZoneId, selected);
    assert.equal(map().findAllByProps({ 'aria-label': 'Быстрые сценарии' }).length, 1);
    await act(async () => root.root.findByProps({ 'aria-label': 'Закрыть обучение' }).props.onClick());
    assert.equal(map().props.selectedZoneId, selected);
    assert.equal(map().findAllByProps({ 'aria-label': 'Сбросить выбор зон' }).length, 1);
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});

test('help opened from breathing keeps its tab and setup mounted', async () => {
  const env = createEnvironment();
  env.storage.set(ONBOARDING_KEY, 'true');
  let root;
  try {
    await act(async () => { root = create(React.createElement(App)); });
    const breathTab = root.root.findAllByProps({ role: 'tab' }).find(item => item.children.some(child => child?.props?.children === 'Дыхание'));
    await act(async () => breathTab.props.onClick());
    assert.equal(breathTab.props['aria-selected'], true);
    await act(async () => root.root.findByProps({ 'aria-label': 'Как пользоваться приложением' }).props.onClick());
    assert.equal(breathTab.props['aria-selected'], true);
    assert.equal(root.root.findByType(BodyMap).props.tourStep, 0);
    await act(async () => root.root.findByProps({ 'aria-label': 'Закрыть обучение' }).props.onClick());
    assert.equal(breathTab.props['aria-selected'], true);
    assert.equal(root.root.findAllByType(BodyMap).length, 0);
  } finally { if (root) await act(async () => root.unmount()); env.cleanup(); }
});
