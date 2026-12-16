import type { BreathCycleSpec, BreathPhase, BreathStage } from './breathwork';

export type CustomBreathMode = 'time' | 'rounds';
export interface CustomBreathConfig {
  inhale: number;
  holdIn: number;
  exhale: number;
  holdOut: number;
  mode: CustomBreathMode;
  minutes: number;
  rounds: number;
}
export const DEFAULT_CUSTOM_BREATH: CustomBreathConfig = { inhale: 5, holdIn: 5, exhale: 5, holdOut: 5, mode: 'time', minutes: 5, rounds: 10 };
const KEY = 'bodyflow_custom_breath_presets_v1';
export const cycleSeconds = (config: CustomBreathConfig) => config.inhale + config.holdIn + config.exhale + config.holdOut;
export function isValidCustomBreath(config: CustomBreathConfig): boolean {
  return [config.inhale, config.holdIn, config.exhale, config.holdOut].every(n => Number.isInteger(n) && n >= 0 && n <= 120)
    && cycleSeconds(config) > 0 && (config.mode === 'time' || config.mode === 'rounds')
    && Number.isInteger(config.minutes) && config.minutes >= 1 && config.minutes <= 120
    && Number.isInteger(config.rounds) && config.rounds >= 1 && config.rounds <= 300;
}
export function loadCustomBreathPresets(): CustomBreathConfig[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((v): v is CustomBreathConfig => !!v && typeof v === 'object' && isValidCustomBreath(v as CustomBreathConfig)).slice(0, 10) : [];
  } catch { return []; }
}
export function saveCustomBreathPresets(presets: CustomBreathConfig[]): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(presets.filter(isValidCustomBreath).slice(0, 10))); return true; }
  catch { return false; }
}

/** Time mode truncates the final phase, so practice ends at exactly the requested duration. */
export function buildCustomBreathStages(config: CustomBreathConfig): BreathStage[] {
  if (!isValidCustomBreath(config)) throw new Error('Invalid custom breathing rhythm');
  const phases: BreathPhase[] = [
    { kind: 'inhale', command: 'ВДОХ', durationSec: config.inhale },
    { kind: 'hold-in', command: 'ЗАДЕРЖКА ПОСЛЕ ВДОХА', durationSec: config.holdIn },
    { kind: 'exhale', command: 'ВЫДОХ', durationSec: config.exhale },
    { kind: 'hold-out', command: 'ЗАДЕРЖКА ПОСЛЕ ВЫДОХА', durationSec: config.holdOut },
  ].filter(phase => phase.durationSec > 0) as BreathPhase[];
  const cycle = cycleSeconds(config);
  const seconds = config.mode === 'time' ? config.minutes * 60 : cycle * config.rounds;
  const rounds = Math.floor(seconds / cycle);
  let remainder = seconds % cycle;
  const cycles: BreathCycleSpec[] = [];
  if (rounds) cycles.push({ rounds, phases });
  if (remainder) {
    const partial: BreathPhase[] = [];
    for (const phase of phases) {
      if (!remainder) break;
      const durationSec = Math.min(phase.durationSec, remainder);
      partial.push({ ...phase, durationSec });
      remainder -= durationSec;
    }
    cycles.push({ rounds: 1, phases: partial, isPartial: true });
  }
  return [{ kind: 'udjayi', number: 1, title: 'Свой ритм', subtitle: 'Индивидуальный цикл дыхания', planSummary: '', essence: '', technique: '', cycles }];
}
