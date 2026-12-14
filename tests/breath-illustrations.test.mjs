import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBreathStages } from '../src/utils/breathwork.ts';

test('all presets expose theme-specific Ujjayi illustrations without adding images to other stages', () => {
  for (const preset of [10, 15, 20, 30]) {
    const [first, ...rest] = buildBreathStages(preset);
    assert.equal(first.imageLight, 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-stage-1-ujjayi-light.jpg');
    assert.equal(first.imageDark, 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-stage-1-ujjayi-dark.jpg');
    assert.ok(rest.every(stage => !stage.imageLight && !stage.imageDark));
  }
});

test('illustration renders lazy, theme-specific images and is omitted without URLs', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { BreathStageIllustration } = await import('../src/components/BreathStageIllustration.tsx');
  const stage = buildBreathStages(10)[0];
  const html = renderToStaticMarkup(React.createElement(BreathStageIllustration, { stage }));
  assert.match(html, /loading="lazy"/);
  assert.match(html, /dark:hidden/);
  assert.match(html, /dark:block/);
  assert.match(html, /Открыть иллюстрацию/);
  assert.equal(renderToStaticMarkup(React.createElement(BreathStageIllustration, { stage: { title: 'Без картинки' } })), '');
});

test('a single supplied image is used in both themes', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { BreathStageIllustration } = await import('../src/components/BreathStageIllustration.tsx');
  const html = renderToStaticMarkup(React.createElement(BreathStageIllustration, {
    stage: { title: 'Этап', imageLight: 'https://example.com/light.jpg' },
  }));
  assert.equal((html.match(/src="https:\/\/example.com\/light.jpg"/g) ?? []).length, 2);
});
