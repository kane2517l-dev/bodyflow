import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('social preview metadata has one BodyFlow image and no Bolt branding', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map(match => match[0]);
  const find = (key, value) => metas.filter(meta => new RegExp(`\\b${key}=["']${value}["']`, 'i').test(meta));
  const url = 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_1200/bodyflow-og-preview.jpg';
  for (const [key, name] of [['property', 'og:image'], ['name', 'twitter:image']]) {
    const tags = find(key, name);
    assert.equal(tags.length, 1, `expected exactly one ${name}`);
    assert.ok(tags[0].includes(`content="${url}"`));
  }
  assert.equal(find('name', 'twitter:card').length, 1);
  assert.ok(find('name', 'twitter:card')[0].includes('summary_large_image'));
  assert.ok(find('property', 'og:title')[0]?.includes('BodyFlow'));
  assert.equal(metas.some(tag => /bolt\.new/i.test(tag)), false);
  for (const tag of find('property', 'og:image:secure_url')) assert.ok(tag.includes(`content="${url}"`));
});
