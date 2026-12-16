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
    const chip = map().findAllByType('button').find(button => button.children.includes('Быстрые сценарии '));
    assert.ok(chip);
    assert.match(chip.props.className, /min-h-11/);
    assert.ok(map().findAllByType('div').some(node => node.props.className?.includes('h-[min(46dvh,420px)]')));
    await act(async () => chip.props.onClick());
    assert.deepEqual(scrollArgs, { behavior: 'smooth', block: 'start' });
    assert.ok(map().findAllByType('div').some(node => node.props.className?.includes('pointer-events-none') && node.props.className.includes('bg-gradient-to-t') && node.props.className.includes('dark:from-slate-900')));
    const zone = map().findAllByProps({ 'aria-label': 'Выбрать зону: Шея' }).find(node => node.type === 'button');
    await act(async () => zone.props.onClick());
    assert.notEqual(map().props.selectedZoneId, null);
    const reset = map().findByProps({ 'aria-label': 'Сбросить выбор зон' });
    assert.ok(reset.parent.findAllByType('p').some(node => node.children.includes('Выбранная зона')));
    await act(async () => root.root.findByProps({ 'aria-label': 'Закрыть панель выбора' }).props.onClick());
    await act(async () => root.root.findByProps({ 'aria-label': 'Сбросить выбор зон' }).props.onClick());
    assert.equal(map().props.selectedZoneId, null);
    assert.equal(root.root.findAllByProps({ 'aria-label': 'Сбросить выбор зон' }).length, 0);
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
