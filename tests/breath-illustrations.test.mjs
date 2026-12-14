import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBreathStages } from '../src/utils/breathwork.ts';

test('all presets expose the exact theme-specific illustrations for all six stages', () => {
  const base = 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/';
  const expected = [
    ['breath-stage-1-ujjayi-light.jpg', 'breath-stage-1-ujjayi-dark.jpg'],
    ['breath-stage-2-kapalabhati-light.webp', 'breath-stage-2-kapalabhati-dark.jpg'],
    ['breath-stage-bhastrika-kumbhaka-light.jpg', 'breath-stage-bhastrika-kumbhaka-dark.jpg'],
    ['breath-stage-4-nadi-shodhana-light.jpg', 'breath-stage-4-nadi-shodhana-dark.jpg'],
    ['breath-stage-5-bhramari-light.jpg', 'breath-stage-5-bhramari-dark.jpg'],
    ['breath-stage-6-antar-mauna-light.jpg', 'breath-stage-6-antar-mauna-dark.jpg'],
  ];
  for (const preset of [10, 15, 20, 30]) {
    const stages = buildBreathStages(preset);
    assert.equal(stages.length, expected.length);
    stages.forEach((stage, index) => {
      assert.equal(stage.imageLight, base + expected[index][0]);
      assert.equal(stage.imageDark, base + expected[index][1]);
    });
  }
});

test('illustration renders lazy, theme-specific images and is omitted without URLs', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { BreathStageIllustration } = await import('../src/components/BreathStageIllustration.tsx');
  for (const stage of buildBreathStages(10)) {
    const html = renderToStaticMarkup(React.createElement(BreathStageIllustration, { stage }));
    assert.match(html, /loading="lazy"/);
    assert.match(html, /dark:hidden/);
    assert.match(html, /dark:block/);
    assert.match(html, /Открыть иллюстрацию/);
  }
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
