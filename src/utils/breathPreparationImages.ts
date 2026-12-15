import type { BreathStageKind } from './breathwork';

const BASE = 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_900';
const STAGE_FILES: Record<BreathStageKind, string> = {
  udjayi: 'stage-1-ujjayi',
  kapalabhati: 'stage-2-kapalabhati-hold',
  bhastrika: 'stage-3-bhastrika-hold',
  'nadi-shodhana': 'stage-4-nadi-shodhana',
  brahmari: 'stage-5-bhramari',
  'antar-mauna': 'stage-6-antar-mauna',
};

export function getBreathPreparationImages(kind: BreathStageKind) {
  const name = STAGE_FILES[kind];
  return { light: `${BASE}/${name}-light.jpg`, dark: `${BASE}/${name}-dark.jpg` };
}

export const BREATH_INTRO_IMAGES = {
  light: `${BASE}/breath-intro-cover-light.jpg`,
  dark: `${BASE}/breath-intro-cover-dark.jpg`,
};
