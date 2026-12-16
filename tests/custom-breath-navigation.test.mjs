import test from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { create } from 'react-test-renderer';
import App from '../src/App.tsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('custom rhythm back returns to breath setup; close returns to the body map', async () => {
  const storage = new Map();
  const localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
  globalThis.localStorage = localStorage;
  globalThis.window = { localStorage, scrollTo() {}, addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout, setInterval, clearInterval };
  globalThis.document = { documentElement: { classList: { add() {}, remove() {} }, style: {} }, addEventListener() {}, removeEventListener() {}, hidden: false };
  let root;
  try {
    await act(async () => { root = create(React.createElement(App)); });
    assert.ok(root.root.findByProps({ 'aria-label': 'Интерактивная карта тела' }));
    const breathTab = root.root.findAllByProps({ role: 'tab' }).find(tab => tab.findAllByType('span').some(span => span.children.includes('Дыхание')));
    await act(async () => breathTab.props.onClick());
    const open = () => root.root.findAllByType('button').find(button => button.children.includes('Свой ритм'));
    await act(async () => open().props.onClick());
    assert.ok(root.root.findByProps({ 'aria-label': 'Настройки своего ритма' }));
    const back = root.root.findAllByType('button').find(button => button.children.includes(' К дыхательному коктейлю'));
    await act(async () => back.props.onClick());
    assert.ok(open());
    await act(async () => open().props.onClick());
    await act(async () => root.root.findByProps({ 'aria-label': 'Закрыть и вернуться на главный экран' }).props.onClick());
    assert.ok(root.root.findByProps({ 'aria-label': 'Интерактивная карта тела' }));
    const sos = root.root.findAllByProps({ role: 'tab' }).find(tab => tab.findAllByType('span').some(span => span.children.includes('Зажим (SOS)')));
    assert.equal(sos.props['aria-selected'], true);
  } finally {
    if (root) await act(async () => root.unmount());
    delete globalThis.localStorage; delete globalThis.window; delete globalThis.document;
  }
});
