import test from 'node:test';
import React from 'react';
import { create } from 'react-test-renderer';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, access, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build } from 'vite';
import { MUSIC_TRACKS } from '../src/utils/music.ts';
import { EXERCISES } from '../src/data/exercises.ts';
import { getTourBodyMaxWidth } from '../src/components/OnboardingSheet.tsx';

test('asset copy honors an alternative Vite outDir and root base', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'bodyflow-vite-'));
  try {
    await mkdir(path.join(root, 'src/assets/images'), { recursive: true });
    await writeFile(path.join(root, 'src/assets/images/example.txt'), 'asset contents');
    await writeFile(path.join(root, 'index.html'), '<!doctype html><html><body><p>fixture</p></body></html>');
    await build({ configFile: path.resolve('vite.config.ts'), root, logLevel: 'silent', build: { outDir: 'different-output' } });
    assert.equal(await readFile(path.join(root, 'different-output/src/assets/images/example.txt'), 'utf8'), 'asset contents');
    await assert.rejects(access(path.join(root, 'dist/src/assets/images/example.txt')));
    assert.ok((await readFile(path.join(root, 'different-output/index.html'), 'utf8')).includes('fixture'));
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('music and exercise image URLs are well-formed Cloudinary HTTPS delivery paths', () => {
  for (const url of [...MUSIC_TRACKS.map(track => track.url), ...EXERCISES.map(ex => ex.imageUrl)]) {
    const parsed = new URL(url);
    assert.equal(parsed.protocol, 'https:');
    assert.equal(parsed.hostname, 'res.cloudinary.com');
    assert.ok(parsed.pathname.includes('/upload/'));
    assert.ok(!url.includes('undefined'));
  }
});

test('tour reserves space for its card and sticky header on short displays', () => {
  for (const [height, card] of [[568, 220], [480, 240], [360, 216], [700, 180]]) {
    const bodyHeight = getTourBodyMaxWidth(height, card) * 462 / 328;
    assert.ok(bodyHeight + card + 88 <= height + 0.01);
  }
  assert.equal(getTourBodyMaxWidth(100, 90), 32 * 328 / 462);
});

test('short-screen spotlight stays above the scrollable card and cleans up sizing', async () => {
  const { OnboardingSheet } = await import('../src/components/OnboardingSheet.tsx');
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  let top = 140;
  const target = { style: { maxWidth: '' }, getBoundingClientRect() { const width = Number.parseFloat(this.style.maxWidth) || 298; return { top, left: 20, width, height: width * 462 / 328 }; } };
  globalThis.window = { innerHeight: 480, innerWidth: 320, scrollBy({ top: delta }) { top -= delta; }, addEventListener() {}, removeEventListener() {} };
  globalThis.document = { activeElement: null, body: {}, querySelector: () => target, addEventListener() {}, removeEventListener() {} };
  let root;
  try {
    await React.act(async () => { root = create(React.createElement(OnboardingSheet, { step: 0, onStepChange() {}, onClose() {} }), { createNodeMock: node => node.props.role === 'dialog' ? { getBoundingClientRect: () => ({ height: 240 }) } : null }); });
    const rect = target.getBoundingClientRect();
    assert.ok(rect.top >= 56);
    assert.ok(rect.top + rect.height < 480 - 240 - 8);
    const dialog = root.root.findByProps({ role: 'dialog' });
    assert.match(dialog.props.className, /max-h-\[60dvh\]/);
    assert.match(dialog.props.className, /overflow-y-auto/);
    assert.ok(dialog.findByProps({ 'aria-label': 'Закрыть обучение' }));
    await React.act(async () => root.unmount()); root = undefined;
    assert.equal(target.style.maxWidth, '');
  } finally {
    if (root) await React.act(async () => root.unmount());
    delete globalThis.window; delete globalThis.document;
  }
});
