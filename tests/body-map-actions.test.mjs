import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import App from '../src/App.tsx';
import { BodyMap } from '../src/components/BodyMap.tsx';
import { QuickScenarios } from '../src/components/QuickScenarios.tsx';
import { QUICK_SCENARIOS } from '../src/types/workout.ts';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('map reset clears zone and scenario while the scroll chip targets quick scenarios', async () => {
  const storage = new Map();
  const localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
  globalThis.localStorage = localStorage;
  globalThis.window = { localStorage, scrollTo() {}, addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout, setInterval, clearInterval };
  globalThis.document = { documentElement: { classList: { add() {}, remove() {} }, style: {} }, addEventListener() {}, removeEventListener() {}, hidden: false };
  let scrollArgs; let root;
  try {
    await act(async () => { root = create(React.createElement(App), { createNodeMock: node => node.props.className?.includes('scroll-mt-14') ? { scrollIntoView: options => { scrollArgs = options; } } : null }); });
    const map = () => root.root.findByType(BodyMap);
    assert.equal(map().props.selectedZoneId, null);
    assert.equal(root.root.findAllByProps({ 'aria-label': 'Совет дня' }).length, 0);
    assert.equal(root.root.findAllByProps({ 'aria-label': 'Сбросить выбор зон' }).length, 0);
    const chip = map().findByProps({ 'aria-label': 'Перейти к быстрым сценариям' });
    assert.ok(chip);
    assert.match(chip.props.className, /\bh-11\b/);
    assert.match(chip.props.className, /\bw-11\b/);
    assert.equal(chip.props.title, 'Быстрые сценарии');
    assert.equal(chip.findAllByType('svg').length, 1);
    assert.equal(chip.children.filter(child => typeof child === 'string' && child.trim()).length, 0);
    assert.match(chip.parent.props.className, /sticky/);
    assert.match(chip.parent.props.className, /pointer-events-none/);
    assert.match(chip.props.className, /pointer-events-auto/);
    assert.ok(chip.parent.findAllByProps({ 'aria-hidden': 'true' }).some(el => el.props.className?.includes('bg-gradient-to-t') && el.props.className.includes('pointer-events-none')));
    assert.ok(map().findAllByType('div').some(node => node.props.className?.includes('aspect-[328/462]')));
    await act(async () => chip.props.onClick());
    assert.deepEqual(scrollArgs, { behavior: 'smooth', block: 'start' });
    const zone = map().findAllByProps({ 'aria-label': 'Выбрать зону: Шея' }).find(node => node.type === 'button');
    await act(async () => zone.props.onClick());
    assert.notEqual(map().props.selectedZoneId, null);
    const reset = map().findByProps({ 'aria-label': 'Сбросить выбор зон' });
    assert.match(reset.props.className, /absolute bottom-0 right-0/);
    assert.equal(map().findAllByProps({ 'aria-label': 'Перейти к быстрым сценариям' }).length, 0);
    assert.match(reset.parent.props.className, /pb-12/);
    await act(async () => root.root.findByProps({ 'aria-label': 'Сбросить выбор зон' }).props.onClick());
    assert.equal(map().props.selectedZoneId, null);
    assert.equal(root.root.findAllByProps({ 'aria-label': 'Сбросить выбор зон' }).length, 0);
    assert.equal(map().findAllByProps({ 'aria-label': 'Перейти к быстрым сценариям' }).length, 1);
    const scenario = QUICK_SCENARIOS.find(item => item.zoneId === 'neck-back');
    await act(async () => root.root.findByType(QuickScenarios).props.onSelectScenario(scenario));
    assert.equal(root.root.findByType(QuickScenarios).props.activeScenarioId, scenario.id);
    assert.equal(map().props.side, 'back');
    assert.equal(map().props.selectedZoneId, 'neck-back');
    await act(async () => root.root.findByProps({ 'aria-label': 'Закрыть панель выбора' }).props.onClick());
    await act(async () => root.root.findByProps({ 'aria-label': 'Сбросить выбор зон' }).props.onClick());
    assert.equal(root.root.findByType(QuickScenarios).props.activeScenarioId, null);
    assert.equal(map().props.selectedZoneId, null);
    assert.equal(map().props.side, 'back', 'reset does not change the body side');
  } finally {
    if (root) await act(async () => root.unmount());
    delete globalThis.localStorage; delete globalThis.window; delete globalThis.document;
  }
});

test('scenario cue follows intersection visibility and selection, and disconnects on unmount', async () => {
  const storage = new Map([['bodyflow_onboarding_seen', 'true']]);
  const localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
  globalThis.localStorage = localStorage;
  globalThis.window = { localStorage, scrollTo() {}, addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout, setInterval, clearInterval };
  globalThis.document = { documentElement: { classList: { add() {}, remove() {} }, style: {} }, addEventListener() {}, removeEventListener() {}, hidden: false };
  const observers = [];
  globalThis.IntersectionObserver = class {
    constructor(callback, options) { this.callback = callback; this.options = options; this.disconnected = false; observers.push(this); }
    observe(target) { this.target = target; }
    disconnect() { this.disconnected = true; }
    emit(isIntersecting) { this.callback([{ isIntersecting, intersectionRatio: isIntersecting ? 0.1 : 0 }]); }
  };
  const target = { scrollIntoView() {} };
  let root;
  try {
    await act(async () => { root = create(React.createElement(App), { createNodeMock: node => node.props.className?.includes('scroll-mt-14') ? target : null }); });
    const map = () => root.root.findByType(BodyMap);
    const chip = () => map().findAllByProps({ 'aria-label': 'Перейти к быстрым сценариям' });
    assert.equal(observers.length, 1);
    assert.equal(observers[0].target, target);
    assert.equal(observers[0].options.rootMargin, '-56px 0px 0px 0px');
    await act(async () => observers[0].emit(false));
    assert.equal(chip().length, 1);
    await act(async () => observers[0].emit(true));
    assert.equal(chip().length, 0);
    await act(async () => observers[0].emit(false));
    assert.equal(chip().length, 1);
    const zone = map().findAllByProps({ 'aria-label': 'Выбрать зону: Шея' }).find(node => node.type === 'button');
    await act(async () => zone.props.onClick());
    assert.equal(chip().length, 0);
    await act(async () => observers[0].emit(true));
    await act(async () => map().props.onResetSelection());
    assert.equal(chip().length, 0, 'reset does not show cue while scenarios are visible');
    await act(async () => observers[0].emit(false));
    assert.equal(chip().length, 1);
    await act(async () => root.unmount()); root = null;
    assert.equal(observers[0].disconnected, true);
  } finally {
    if (root) await act(async () => root.unmount());
    delete globalThis.IntersectionObserver; delete globalThis.localStorage; delete globalThis.window; delete globalThis.document;
  }
});

test('scenario visibility falls back to scroll and viewport measurements without an observer', async () => {
  const storage = new Map([['bodyflow_onboarding_seen', 'true']]);
  const localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
  const listeners = new Map();
  const add = (type, fn) => { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); };
  const remove = (type, fn) => listeners.get(type)?.delete(fn);
  globalThis.localStorage = localStorage;
  globalThis.window = { localStorage, innerHeight: 600, innerWidth: 320, scrollTo() {}, addEventListener: add, removeEventListener: remove, setTimeout, clearTimeout, setInterval, clearInterval };
  globalThis.document = { documentElement: { classList: { add() {}, remove() {} }, style: {} }, addEventListener() {}, removeEventListener() {}, hidden: false };
  let top = 700;
  const target = { scrollIntoView() {}, getBoundingClientRect: () => ({ top, bottom: top + 200, left: 0, right: 320 }) };
  let root;
  try {
    await act(async () => { root = create(React.createElement(App), { createNodeMock: node => node.props.className?.includes('scroll-mt-14') ? target : null }); });
    const chip = () => root.root.findByType(BodyMap).findAllByProps({ 'aria-label': 'Перейти к быстрым сценариям' });
    assert.equal(chip().length, 1);
    top = 550;
    await act(async () => { for (const fn of listeners.get('scroll') ?? []) fn(); });
    assert.equal(chip().length, 0);
    top = -300;
    await act(async () => { for (const fn of listeners.get('resize') ?? []) fn(); });
    assert.equal(chip().length, 1);
  } finally {
    if (root) await act(async () => root.unmount());
    delete globalThis.localStorage; delete globalThis.window; delete globalThis.document;
  }
});
