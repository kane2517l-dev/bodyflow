import { normalizeBreathPhase } from './breathPhase';

export type BreathPresetId = 10 | 15 | 20 | 30;

export interface BreathPreset {
  id: BreathPresetId;
  label: string;
  totalMinutes: number;
}

export const BREATH_PRESETS: BreathPreset[] = [
  { id: 10, label: '10 мин • Экспресс', totalMinutes: 10 },
  { id: 15, label: '15 мин • Баланс', totalMinutes: 15 },
  { id: 20, label: '20 мин • Глубокий', totalMinutes: 20 },
  { id: 30, label: '30 мин • Полный', totalMinutes: 30 },
];

export type BreathPhaseKind =
  | 'inhale'
  | 'exhale'
  | 'hold-in'
  | 'hold-out'
  | 'kapalabhati'
  | 'bhastrika'
  | 'recovery'
  | 'nadi-inhale-left'
  | 'nadi-hold-left'
  | 'nadi-exhale-right'
  | 'nadi-inhale-right'
  | 'nadi-hold-right'
  | 'nadi-exhale-left'
  | 'silence';

export type BreathStageKind =
  | 'udjayi'
  | 'kapalabhati'
  | 'bhastrika'
  | 'nadi-shodhana'
  | 'brahmari'
  | 'antar-mauna';

export interface BreathPhase {
  kind: BreathPhaseKind;
  /** User-facing command, e.g. «ВДОХ» */
  command: string;
  /** Seconds this phase lasts */
  durationSec: number;
  /** Short sub-hint shown under the command (optional) */
  hint?: string;
  /** For Nadi Shodhana phases: which nostril is active */
  nostril?: 'left' | 'right';
}

export interface BreathCycleSpec {
  /** Label of one round, e.g. «Круг» */
  rounds: number;
  phases: BreathPhase[];
  /** A truncated final round must not count as a complete round. */
  isPartial?: boolean;
}

export interface BreathStage {
  kind: BreathStageKind;
  number: number;
  title: string;
  subtitle: string;
  /** Human-readable plan summary for the setup screen */
  planSummary: string;
  /** Short essence shown in the plan list */
  essence: string;
  /** Step-by-step technique instructions */
  technique: string;
  /** Optional theme-specific technique illustrations. */
  imageLight?: string;
  imageDark?: string;
  cycles: BreathCycleSpec[];
}

const STAGE_INFO: Record<
  BreathStageKind,
  Pick<BreathStage, 'essence' | 'technique' | 'imageLight' | 'imageDark'>
> = {
  udjayi: {
    imageLight: 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-stage-1-ujjayi-light.jpg',
    imageDark: 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-stage-1-ujjayi-dark.jpg',
    essence: 'Плавное включение лёгких снизу вверх с мягким шипением в горле.',
    technique:
      'Сядьте с прямой спиной. Слегка сожмите голосовую щель, словно шёпотом произносите звук «Х-а-а» с закрытым ртом. Дышите через нос плавно, растягивая вдох от живота к ключицам и длинный контролируемый выдох.',
  },
  kapalabhati: {
    imageLight: 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-stage-2-kapalabhati-light.webp',
    imageDark: 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-stage-2-kapalabhati-dark.jpg',
    essence: 'Очищение дыхательных путей, разогрев и пробуждение нервной системы.',
    technique:
      'Выполняйте резкие, акцентированные выдохи через нос за счёт быстрого сокращения мышц живота внутрь. Вдох происходит пассивно при расслаблении живота. Плечи и грудная клетка остаются неподвижными.',
  },
  bhastrika: {
    imageLight: 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-stage-bhastrika-kumbhaka-light.jpg',
    imageDark: 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-stage-bhastrika-kumbhaka-dark.jpg',
    essence: 'Пиковый прилив энергии, насыщение кислородом и раскрытие грудной клетки.',
    technique:
      'Делайте глубокие, мощные вдохи и выдохи через нос с одинаковым усилием. Можно подключать руки: на активном вдохе поднимайте руки вверх, на резком выдохе прижимайте локти к рёбрам.',
  },
  'nadi-shodhana': {
    imageLight: 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-stage-4-nadi-shodhana-light.jpg',
    imageDark: 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-stage-4-nadi-shodhana-dark.jpg',
    essence: 'Выравнивание пульса и баланс нервной системы после активной фазы.',
    technique:
      'Большим пальцем правой руки закройте правую ноздрю и плавно вдохните через левую. После короткой паузы закройте левую ноздрю безымянным пальцем и медленно выдохните через правую. Повторите в обратную сторону.',
  },
  brahmari: {
    imageLight: 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-stage-5-bhramari-light.jpg',
    imageDark: 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-stage-5-bhramari-dark.jpg',
    essence: 'Снятие ментального напряжения и переход в состояние внутренней тишины.',
    technique:
      'Прикройте глаза и мягко прижмите козелки ушей. На длинном спокойном выдохе тяните ровный звук «М-м-м», чувствуя вибрацию в области межбровья.',
  },
  'antar-mauna': {
    imageLight: 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-stage-6-antar-mauna-light.jpg',
    imageDark: 'https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-stage-6-antar-mauna-dark.jpg',
    essence: 'Наблюдение за внутренней тишиной и завершение практики.',
    technique:
      'Дышите свободно, ничего не контролируя. Просто наблюдайте за тишиной и ощущениями тела, позволяя дыханию успокаиваться естественно.',
  },
};

interface StageTiming {
  ujjayi: { durationSec: number; inhaleSec: number; exhaleSec: number };
  kapalabhati: { rounds: number; pumpSec: number; holdSec: number; recoverySec: number };
  bhastrika: { rounds: number; pumpSec: number; holdSec: number; recoverySec: number };
  nadi: { durationSec: number; inhaleSec: number; holdSec: number; exhaleSec: number };
  brahmari: { durationSec: number; inhaleSec: number; exhaleSec: number };
  silence: number;
}

const STAGE_TIMINGS: Record<BreathPresetId, StageTiming> = {
  10: {
    ujjayi: { durationSec: 90, inhaleSec: 4, exhaleSec: 6 },
    kapalabhati: { rounds: 2, pumpSec: 45, holdSec: 30, recoverySec: 20 },
    bhastrika: { rounds: 1, pumpSec: 30, holdSec: 30, recoverySec: 20 },
    nadi: { durationSec: 150, inhaleSec: 4, holdSec: 4, exhaleSec: 6 },
    brahmari: { durationSec: 60, inhaleSec: 4, exhaleSec: 8 },
    silence: 40,
  },
  15: {
    ujjayi: { durationSec: 120, inhaleSec: 5, exhaleSec: 6 },
    kapalabhati: { rounds: 3, pumpSec: 50, holdSec: 40, recoverySec: 20 },
    bhastrika: { rounds: 2, pumpSec: 35, holdSec: 35, recoverySec: 20 },
    nadi: { durationSec: 150, inhaleSec: 4, holdSec: 4, exhaleSec: 6 },
    brahmari: { durationSec: 78, inhaleSec: 4, exhaleSec: 9 },
    silence: 40,
  },
  20: {
    ujjayi: { durationSec: 150, inhaleSec: 5, exhaleSec: 7 },
    kapalabhati: { rounds: 3, pumpSec: 60, holdSec: 50, recoverySec: 25 },
    bhastrika: { rounds: 2, pumpSec: 45, holdSec: 45, recoverySec: 25 },
    nadi: { durationSec: 270, inhaleSec: 4, holdSec: 6, exhaleSec: 8 },
    brahmari: { durationSec: 90, inhaleSec: 5, exhaleSec: 10 },
    silence: 60,
  },
  30: {
    ujjayi: { durationSec: 210, inhaleSec: 6, exhaleSec: 8 },
    kapalabhati: { rounds: 4, pumpSec: 75, holdSec: 60, recoverySec: 30 },
    bhastrika: { rounds: 3, pumpSec: 50, holdSec: 60, recoverySec: 30 },
    nadi: { durationSec: 330, inhaleSec: 5, holdSec: 8, exhaleSec: 10 },
    brahmari: { durationSec: 120, inhaleSec: 5, exhaleSec: 10 },
    silence: 60,
  },
};

function buildUjjayiStage(number: number, t: StageTiming['ujjayi']): BreathStage {
  const breathCycle = t.inhaleSec + t.exhaleSec;
  return {
    kind: 'udjayi',
    number,
    title: 'Настройка и Уджайи',
    subtitle: 'Полное дыхание «дуетом океана»',
    planSummary: `${t.durationSec} сек · вдох ${t.inhaleSec}с, выдох ${t.exhaleSec}с`,
    ...STAGE_INFO.udjayi,
    cycles: [
      {
        rounds: Math.max(1, Math.round(t.durationSec / breathCycle)),
        phases: [
          { kind: 'inhale', command: 'ВДОХ', durationSec: t.inhaleSec },
          { kind: 'exhale', command: 'ВЫДОХ', durationSec: t.exhaleSec },
        ],
      },
    ],
  };
}

function buildKapalabhatiStage(
  number: number,
  t: StageTiming['kapalabhati']
): BreathStage {
  return {
    kind: 'kapalabhati',
    number,
    title: 'Капалабхати + задержка',
    subtitle: 'Ритмичные выдохи и Кумбхака с бандхами',
    planSummary: `${t.rounds} круга: ${t.pumpSec}с выдохи → ${t.holdSec}с задержка → ${t.recoverySec}с покой`,
    ...STAGE_INFO.kapalabhati,
    cycles: [
      {
        rounds: t.rounds,
        phases: [
          {
            kind: 'kapalabhati',
            command: 'АКТИВНЫЕ ВЫДОХИ',
            durationSec: t.pumpSec,
            hint: 'Резкие выдохи через нос',
          },
          {
            kind: 'hold-in',
            command: 'ЗАДЕРЖКА НА ВДОХЕ',
            durationSec: t.holdSec,
            hint: 'Подтяните корневой и горловой замки',
          },
          {
            kind: 'recovery',
            command: 'СПОКОЙНОЕ ДЫХАНИЕ',
            durationSec: t.recoverySec,
          },
        ],
      },
    ],
  };
}

function buildBhastrikaStage(
  number: number,
  t: StageTiming['bhastrika']
): BreathStage {
  return {
    kind: 'bhastrika',
    number,
    title: 'Бхастрика + задержка',
    subtitle: '«Кузнечные меха» и Кумбхака',
    planSummary: `${t.rounds} круга: ${t.pumpSec}с интенсивное дыхание → ${t.holdSec}с задержка → ${t.recoverySec}с отдых`,
    ...STAGE_INFO.bhastrika,
    cycles: [
      {
        rounds: t.rounds,
        phases: [
          {
            kind: 'bhastrika',
            command: 'ИНТЕНСИВНОЕ ДЫХАНИЕ',
            durationSec: t.pumpSec,
            hint: 'Мощные вдохи и выдохи',
          },
          {
            kind: 'hold-in',
            command: 'ЗАДЕРЖКА НА ВДОХЕ',
            durationSec: t.holdSec,
            hint: 'Подтяните корневой и горловой замки',
          },
          { kind: 'recovery', command: 'СПОКОЙНЫЙ ОТДЫХ', durationSec: t.recoverySec },
        ],
      },
    ],
  };
}

function buildNadiStage(number: number, t: StageTiming['nadi']): BreathStage {
  const halfCycle = t.inhaleSec + t.holdSec + t.exhaleSec;
  return {
    kind: 'nadi-shodhana',
    number,
    title: 'Нади Шодхана',
    subtitle: 'Попеременное дыхание через ноздри',
    planSummary: `${t.durationSec} сек · ритм ${t.inhaleSec}-${t.holdSec}-${t.exhaleSec}`,
    ...STAGE_INFO['nadi-shodhana'],
    cycles: [
      {
        rounds: Math.max(1, Math.round(t.durationSec / (halfCycle * 2))),
        phases: [
          {
            kind: 'nadi-inhale-left',
            command: 'ВДОХ ЛЕВОЙ',
            durationSec: t.inhaleSec,
            nostril: 'left',
          },
          {
            kind: 'nadi-hold-left',
            command: 'ЗАДЕРЖКА',
            durationSec: t.holdSec,
            nostril: 'left',
          },
          {
            kind: 'nadi-exhale-right',
            command: 'ВЫДОХ ПРАВОЙ',
            durationSec: t.exhaleSec,
            nostril: 'right',
          },
          {
            kind: 'nadi-inhale-right',
            command: 'ВДОХ ПРАВОЙ',
            durationSec: t.inhaleSec,
            nostril: 'right',
          },
          {
            kind: 'nadi-hold-right',
            command: 'ЗАДЕРЖКА',
            durationSec: t.holdSec,
            nostril: 'right',
          },
          {
            kind: 'nadi-exhale-left',
            command: 'ВЫДОХ ЛЕВОЙ',
            durationSec: t.exhaleSec,
            nostril: 'left',
          },
        ],
      },
    ],
  };
}

function buildBrahmariStage(
  number: number,
  t: StageTiming['brahmari']
): BreathStage {
  return {
    kind: 'brahmari',
    number,
    title: 'Брамари',
    subtitle: '«Жужжание пчелы»',
    planSummary: `${t.durationSec} сек · вдох ${t.inhaleSec}с → выдох «М-м-м» ${t.exhaleSec}с`,
    ...STAGE_INFO.brahmari,
    cycles: [
      {
        rounds: Math.max(1, Math.round(t.durationSec / (t.inhaleSec + t.exhaleSec))),
        phases: [
          { kind: 'inhale', command: 'ВДОХ', durationSec: t.inhaleSec },
          {
            kind: 'exhale',
            command: 'ЗВУК М-М-М',
            durationSec: t.exhaleSec,
            hint: 'Протяжный выдох с гудением',
          },
        ],
      },
    ],
  };
}

function buildSilenceStage(number: number, durationSec: number): BreathStage {
  return {
    kind: 'antar-mauna',
    number,
    title: 'Антар Мауна',
    subtitle: 'Наблюдение за внутренней тишиной',
    planSummary: `${durationSec} сек тишины`,
    ...STAGE_INFO['antar-mauna'],
    cycles: [
      {
        rounds: 1,
        phases: [{ kind: 'silence', command: 'ТИШИНА', durationSec }],
      },
    ],
  };
}

export function buildBreathStages(presetId: BreathPresetId): BreathStage[] {
  const t = STAGE_TIMINGS[presetId];
  return [
    buildUjjayiStage(1, t.ujjayi),
    buildKapalabhatiStage(2, t.kapalabhati),
    buildBhastrikaStage(3, t.bhastrika),
    buildNadiStage(4, t.nadi),
    buildBrahmariStage(5, t.brahmari),
    buildSilenceStage(6, t.silence),
  ];
}

export function getStageTotalSec(stage: BreathStage): number {
  return stage.cycles.reduce(
    (sum, cycle) =>
      sum +
      cycle.rounds * cycle.phases.reduce((p, phase) => p + (Number.isFinite(phase.durationSec) ? Math.max(0, phase.durationSec) : 0), 0),
    0
  );
}

export function getSessionTotalSec(stages: BreathStage[]): number {
  return stages.reduce((sum, stage) => sum + getStageTotalSec(stage), 0);
}

export function formatBreathTime(totalSec: number): string {
  const safe = Math.max(0, Math.ceil(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function isHoldPhase(kind: BreathPhaseKind): boolean {
  const action = normalizeBreathPhase(kind);
  return action === 'hold-in' || action === 'hold-out';
}

/** Flattened runtime view of the whole session for the practice screen */
export interface BreathFlatPhase {
  stageIndex: number;
  stage: BreathStage;
  cycleIndex: number;
  cycleRound: number;
  cycleRounds: number;
  phase: BreathPhase;
  phaseIndexInCycle: number;
}

export function flattenBreathSession(
  stages: BreathStage[]
): BreathFlatPhase[] {
  const flat: BreathFlatPhase[] = [];
  stages.forEach((stage, stageIndex) => {
    stage.cycles.forEach((cycle, cycleIndex) => {
      for (let round = 1; round <= cycle.rounds; round++) {
        cycle.phases.forEach((phase, phaseIndexInCycle) => {
          if (!Number.isFinite(phase.durationSec) || phase.durationSec <= 0) return;
          flat.push({
            stageIndex,
            stage,
            cycleIndex,
            cycleRound: round,
            cycleRounds: cycle.rounds,
            phase,
            phaseIndexInCycle,
          });
        });
      }
    });
  });
  return flat;
}
