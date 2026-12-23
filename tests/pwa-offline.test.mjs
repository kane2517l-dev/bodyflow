import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { build } from 'vite';

test('worker precaches atomically, claims on activation, and never intercepts external or ranged media', async () => {
  const source = (await readFile('public/sw.js', 'utf8')).replace('__BUILD_REVISION__', 'new').replace('__PRECACHE_URLS__', JSON.stringify(['/index.html', '/assets/app.js', '/icon-192.png'])).replace('__SHELL_URL__', JSON.stringify('/index.html'));
  const listeners = {}; const removed = []; const added = []; let claimed = 0; let fetches = 0;
  const values = new Map([['/index.html', 'shell'], ['/assets/app.js', 'script']]);
  const cache = { async addAll(list) { added.push(...list); }, async match(url) { return values.get(url); } };
  const caches = { async open() { return cache; }, async keys() { return ['bodyflow-core-old', 'bodyflow-core-new', 'unrelated']; }, async delete(name) { removed.push(name); } };
  const self = { location: { origin: 'https://example.test' }, clients: { async claim() { claimed++; } }, addEventListener(type, fn) { listeners[type] = fn; } };
  vm.runInNewContext(source, { self, caches, URL, fetch: async () => { fetches++; return 'network'; } });
  let promise; listeners.install({ waitUntil(p) { promise = p; } }); await promise;
  assert.deepEqual(added, ['/index.html', '/assets/app.js', '/icon-192.png']);
  listeners.activate({ waitUntil(p) { promise = p; } }); await promise;
  assert.deepEqual(removed, ['bodyflow-core-old']); assert.equal(claimed, 1);
  const request = (url, opts = {}) => ({ url, method: opts.method ?? 'GET', mode: opts.mode ?? 'cors', headers: { has: key => key === 'range' && Boolean(opts.range) } });
  const respond = req => { let output; listeners.fetch({ request: req, respondWith(p) { output = p; } }); return output; };
  assert.equal(await respond(request('https://example.test/deep', { mode: 'navigate' })), 'shell');
  assert.equal(await respond(request('https://example.test/assets/app.js')), 'script');
  assert.equal(respond(request('https://example.test/assets/app.js', { range: true })), undefined);
  assert.equal(respond(request('https://res.cloudinary.com/x.mp4')), undefined);
  assert.equal(respond(request('https://example.test/unlisted.js')), undefined);
  assert.equal(respond(request('https://example.test/', { method: 'POST' })), undefined);
  assert.equal(fetches, 0);
});

test('production build injects revisioned shell and respects an alternate base and output directory', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'bodyflow-pwa-'));
  try {
    await mkdir(path.join(root, 'public'), { recursive: true });
    await writeFile(path.join(root, 'public/sw.js'), await readFile('public/sw.js'));
    await writeFile(path.join(root, 'public/icon-192.png'), 'icon');
    await writeFile(path.join(root, 'index.html'), '<html><body>first</body></html>');
    const config = { configFile: path.resolve('vite.config.ts'), root, base: '/nested/', logLevel: 'silent', build: { outDir: 'site' } };
    await build(config);
    const first = await readFile(path.join(root, 'site/sw.js'), 'utf8');
    assert.match(first, /bodyflow-core-[a-f0-9]{16}/);
    assert.match(first, /"\/nested\/index.html"/);
    assert.match(first, /"\/nested\/icon-192.png"/);
    assert.doesNotMatch(first, /__PRECACHE_URLS__/);
    await writeFile(path.join(root, 'index.html'), '<html><body>second</body></html>');
    await build(config);
    const second = await readFile(path.join(root, 'site/sw.js'), 'utf8');
    assert.notEqual(first.match(/bodyflow-core-[a-f0-9]{16}/)[0], second.match(/bodyflow-core-[a-f0-9]{16}/)[0]);
  } finally { await rm(root, { recursive: true, force: true }); }
});
