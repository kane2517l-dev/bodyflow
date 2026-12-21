export type WorkoutMode = 'sos' | 'stretch' | 'fitness';

export const ZONE_SELECTION_LIMIT: Record<WorkoutMode, number> = { sos: 3, stretch: 4, fitness: 4 };

export type BodySide = 'front' | 'back';

export type EquipmentId = 'bodyweight' | 'bands' | 'dumbbells';

export type EnergyLevel = 'gentle' | 'energetic';

export interface BodyZone {
  id: string;
  name: string;
  shortLabel: string[];
  side: BodySide;
  hint: string;
}

export interface QuickScenario {
  id: string;
  title: string;
  durationMinutes: number;
  mode: WorkoutMode;
  side: BodySide;
  zoneId: string;
  zoneLabel: string;
  subtitle: string;
  fixedExerciseIds?: string[];
  isFlagship?: boolean;
  badgeLabel?: string;
}

export interface ModeTheme {
  id: WorkoutMode;
  label: string;
  shortLabel: string;
  description: string;
  hex: string;
  hexHover: string;
  hexLight: string;
  hexSoftBg: string;
  textClass: string;
  bgClass: string;
  bgHoverClass: string;
  softBgClass: string;
  borderClass: string;
  ringClass: string;
}

export const MODE_THEMES: Record<WorkoutMode, ModeTheme> = {
  sos: {
    id: 'sos',
    label: 'Снять зажим (SOS)',
    shortLabel: 'SOS',
    description: 'Мягкая разгрузка мышц',
    hex: '#F97316',
    hexHover: '#EA580C',
    hexLight: 'var(--bf-sos-light)',
    hexSoftBg: 'var(--bf-sos-soft)',
    textClass: 'text-[#EA580C] dark:text-orange-400',
    bgClass: 'bg-[#F97316]',
    bgHoverClass: 'hover:bg-[#EA580C]',
    softBgClass: 'bg-orange-50 dark:bg-orange-500/15',
    borderClass: 'border-orange-200 dark:border-orange-500/30',
    ringClass: 'focus-visible:ring-[#F97316]',
  },
  stretch: {
    id: 'stretch',
    label: 'Растяжка',
    shortLabel: 'Растяжка',
    description: 'Гибкость и лёгкость',
    hex: '#10B981',
    hexHover: '#059669',
    hexLight: 'var(--bf-stretch-light)',
    hexSoftBg: 'var(--bf-stretch-soft)',
    textClass: 'text-[#059669] dark:text-emerald-400',
    bgClass: 'bg-[#10B981]',
    bgHoverClass: 'hover:bg-[#059669]',
    softBgClass: 'bg-emerald-50 dark:bg-emerald-500/15',
    borderClass: 'border-emerald-200 dark:border-emerald-500/30',
    ringClass: 'focus-visible:ring-[#10B981]',
  },
  fitness: {
    id: 'fitness',
    label: 'Фитнес',
    shortLabel: 'Фитнес',
    description: 'Тонус и сила',
    hex: '#2563EB',
    hexHover: '#1D4ED8',
    hexLight: 'var(--bf-fitness-light)',
    hexSoftBg: 'var(--bf-fitness-soft)',
    textClass: 'text-[#2563EB] dark:text-blue-400',
    bgClass: 'bg-[#2563EB]',
    bgHoverClass: 'hover:bg-[#1D4ED8]',
    softBgClass: 'bg-blue-50 dark:bg-blue-500/15',
    borderClass: 'border-blue-200 dark:border-blue-500/30',
    ringClass: 'focus-visible:ring-[#2563EB]',
  },
};

export const FRONT_ZONES: BodyZone[] = [
  {
    id: 'neck-front',
    name: 'Шея',
    shortLabel: ['Шея'],
    side: 'front',
    hint: 'Передняя и боковая поверхность шеи',
  },
  {
    id: 'shoulders',
    name: 'Плечи',
    shortLabel: ['Плечи'],
    side: 'front',
    hint: 'Дельтовидные мышцы и плечевые суставы',
  },
  {
    id: 'chest',
    name: 'Грудь',
    shortLabel: ['Грудь'],
    side: 'front',
    hint: 'Грудные мышцы и раскрытие грудной клетки',
  },
  {
    id: 'abs',
    name: 'Пресс',
    shortLabel: ['Пресс'],
    side: 'front',
    hint: 'Прямая и косые мышцы живота, глубокий кор',
  },
  {
    id: 'hips',
    name: 'Тазобедренные суставы',
    shortLabel: ['Тазобедренные', 'суставы'],
    side: 'front',
    hint: 'Сгибатели бедра и подвижность таза',
  },
  {
    id: 'quads',
    name: 'Передняя поверхность бедра',
    shortLabel: ['Передняя', 'часть бедра'],
    side: 'front',
    hint: 'Квадрицепсы и передняя линия ног',
  },
  {
    id: 'knees',
    name: 'Колени',
    shortLabel: ['Колени'],
    side: 'front',
    hint: 'Стабилизация и мягкая мобилизация коленей',
  },
  {
    id: 'feet',
    name: 'Стопы',
    shortLabel: ['Стопы'],
    side: 'front',
    hint: 'Голеностоп, свод стопы и подошвенная фасция',
  },
];

export const BACK_ZONES: BodyZone[] = [
  {
    id: 'neck-back',
    name: 'Шея',
    shortLabel: ['Шея'],
    side: 'back',
    hint: 'Шейно-воротниковая зона и основание черепа',
  },
  {
    id: 'upper-back',
    name: 'Верх спины (грудной отдел)',
    shortLabel: ['Верх спины', '(грудной отдел)'],
    side: 'back',
    hint: 'Межлопаточная область, трапеции и грудной отдел',
  },
  {
    id: 'lower-back',
    name: 'Поясница',
    shortLabel: ['Поясница'],
    side: 'back',
    hint: 'Поясничный отдел и разгибатели спины',
  },
  {
    id: 'glutes',
    name: 'Ягодицы',
    shortLabel: ['Ягодицы'],
    side: 'back',
    hint: 'Большая и средняя ягодичные, грушевидная мышца',
  },
  {
    id: 'hamstrings',
    name: 'Задняя поверхность бедра',
    shortLabel: ['Задняя', 'часть бедра'],
    side: 'back',
    hint: 'Бицепс бедра и задняя мышечная цепь',
  },
  {
    id: 'calves',
    name: 'Икры',
    shortLabel: ['Икры'],
    side: 'back',
    hint: 'Икроножные, камбаловидные и ахиллово сухожилие',
  },
];

export const ALL_ZONES: BodyZone[] = [...FRONT_ZONES, ...BACK_ZONES];

export const QUICK_SCENARIOS: QuickScenario[] = [
  {
    id: 'morning-full-body',
    title: 'Утренняя зарядка',
    durationMinutes: 8,
    mode: 'stretch',
    side: 'front',
    zoneId: 'full-body',
    zoneLabel: 'Всё тело',
    subtitle: 'Разминка сверху вниз: шея, спина, таз и ноги',
    fixedExerciseIds: [
      'str-01', // Шея: Растяжка боковой поверхности шеи
      'sos-03', // Плечи: Круги плечами с акцентом на опускание
      'str-06', // Грудной отдел / плечи: Поза щенка
      'sos-05', // Спина / поясница: Поза «Кошка-Корова»
      'str-09', // Тазобедренные суставы: Выпад на колене для сгибателей бедра
      'str-13', // Ноги / бёдра: Наклон к прямой ноге (полушпагат на колене)
      'sos-16', // Стопы / икры: Перекаты с пятки на носок стоя у опоры
    ],
    isFlagship: true,
    badgeLabel: 'Всё тело',
  },
  {
    id: 'office-neck',
    title: 'Офисная шея',
    durationMinutes: 5,
    mode: 'sos',
    side: 'back',
    zoneId: 'neck-back',
    zoneLabel: 'Шея и воротниковая зона',
    subtitle: 'После работы за экраном',
  },
  {
    id: 'tired-lower-back',
    title: 'Устала поясница',
    durationMinutes: 7,
    mode: 'sos',
    side: 'back',
    zoneId: 'lower-back',
    zoneLabel: 'Поясница',
    subtitle: 'Мягкая разгрузка спины',
  },
  {
    id: 'gym-warmup',
    title: 'Разминка перед залом',
    durationMinutes: 8,
    mode: 'stretch',
    side: 'front',
    zoneId: 'shoulders',
    zoneLabel: 'Суставная разминка',
    subtitle: 'Плечи, корпус и таз',
  },
];

export const DURATION_OPTIONS = [5, 10, 15] as const;

export const ENERGY_LEVEL_OPTIONS: {
  id: EnergyLevel;
  label: string;
}[] = [
  {
    id: 'gentle',
    label: 'Мягкий',
  },
  {
    id: 'energetic',
    label: 'Бодрый',
  },
];

export function getDefaultEnergyLevel(mode: WorkoutMode): EnergyLevel {
  return mode === 'sos' ? 'gentle' : 'energetic';
}

export const EQUIPMENT_OPTIONS: {
  id: EquipmentId;
  label: string;
  caption: string;
}[] = [
  {
    id: 'bodyweight',
    label: 'Свой вес',
    caption: 'Без инвентаря',
  },
  {
    id: 'bands',
    label: 'Резинки',
    caption: 'Фитнес-ленты',
  },
  {
    id: 'dumbbells',
    label: 'Гантели',
    caption: 'Любой вес',
  },
];

export interface WorkoutSelectionSummary {
  title: string;
  zoneName: string;
  mode: WorkoutMode;
  side: BodySide;
  durationMinutes: number;
  equipment?: EquipmentId;
  isScenario: boolean;
}
