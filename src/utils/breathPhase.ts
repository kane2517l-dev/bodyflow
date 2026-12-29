/** Shared semantic categories for the visual guide and phase-boundary cues. */
export type BreathPhaseAction = 'inhale' | 'hold-in' | 'exhale' | 'hold-out' | 'active' | 'rest';

export const BREATH_SPHERE_MIN = 0.62;
export const BREATH_SPHERE_MAX = 1;
export const BREATH_SPHERE_NEUTRAL = 0.82;

/** Normalize the internal keys, including Nadi variants, and explicit Russian labels. */
export function normalizeBreathPhase(kind: string): BreathPhaseAction {
  const key = kind.trim().toLowerCase().replace(/[_\s]+/g, '-');
  if (key === 'inhale' || key.startsWith('nadi-inhale-') || key === 'вдох') return 'inhale';
  if (key === 'exhale' || key.startsWith('nadi-exhale-') || key === 'выдох') return 'exhale';
  if (key === 'hold-in' || key.startsWith('nadi-hold-') || key === 'задержка-после-вдоха' || key === 'задержка-на-вдохе') return 'hold-in';
  if (key === 'hold-out' || key === 'задержка-после-выдоха' || key === 'задержка-на-выдохе') return 'hold-out';
  if (key === 'kapalabhati' || key === 'bhastrika') return 'active';
  return 'rest';
}

/** Pure function of the same active-only phase time used by the practice timer. */
export function getBreathSphereScale(kind: string, elapsedMs: number, durationSec: number): number {
  const action = normalizeBreathPhase(kind);
  const elapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
  const duration = Number.isFinite(durationSec) ? Math.max(0, durationSec * 1000) : 0;
  const progress = duration > 0 ? Math.min(1, elapsed / duration) : 1;
  const range = BREATH_SPHERE_MAX - BREATH_SPHERE_MIN;
  switch (action) {
    case 'inhale': return BREATH_SPHERE_MIN + range * progress;
    case 'exhale': return BREATH_SPHERE_MAX - range * progress;
    case 'hold-in': return BREATH_SPHERE_MAX;
    case 'hold-out': return BREATH_SPHERE_MIN;
    // Active practices are rhythmic rather than one long inhale/exhale.
    case 'active': return 0.85 + 0.05 * (1 - Math.cos(2 * Math.PI * elapsed / (kind === 'bhastrika' ? 1500 : 1000)));
    case 'rest': return BREATH_SPHERE_NEUTRAL;
  }
}
