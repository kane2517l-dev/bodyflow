import { useEffect, useRef, useState } from 'react';
import { Dumbbell, Repeat } from 'lucide-react';
import { Exercise } from '../data/exercises';
import { MODE_THEMES, WorkoutMode } from '../types/workout';

interface ExerciseVisualCardProps {
  exercise: Exercise;
  mode?: WorkoutMode;
  isPaused: boolean;
  currentSet?: number;
  totalSets?: number;
  embedded?: boolean;
}

type PostureKind = 'lying' | 'seated' | 'quadruped' | 'standing';

const BACK_PREFERRED_ZONES = new Set([
  'upper_back',
  'lower_back',
  'glutes',
  'hamstrings',
  'calves',
]);

const ZONE_LABELS_RU: Record<string, string> = {
  neck: 'Шея',
  shoulders: 'Плечи',
  chest: 'Грудь',
  upper_back: 'Верх спины',
  lower_back: 'Поясница',
  abs: 'Пресс',
  hips: 'Тазобедренные',
  glutes: 'Ягодицы',
  quads: 'Бёдра спереди',
  hamstrings: 'Бёдра сзади',
  knees: 'Колени',
  calves: 'Икры',
  feet: 'Стопы',
};

function detectPosture(exerciseName: string): {
  kind: PostureKind;
  label: string;
} {
  const lower = exerciseName.toLowerCase();

  if (
    lower.includes('кошка') ||
    lower.includes('ребёнка') ||
    lower.includes('ребенка') ||
    lower.includes('щенка') ||
    lower.includes('четвереньк')
  ) {
    return { kind: 'quadruped', label: 'На четвереньках' };
  }

  if (
    lower.includes('лёжа') ||
    lower.includes('лежа') ||
    lower.includes('на спине') ||
    lower.includes('на боку') ||
    lower.includes('на животе') ||
    lower.includes('сфинкса') ||
    lower.includes('лодочка') ||
    lower.includes('мёртвый жук') ||
    lower.includes('мертвый жук') ||
    lower.includes('ягодичный мостик')
  ) {
    return { kind: 'lying', label: 'Поза лёжа' };
  }

  if (lower.includes('сидя') || lower.includes('бабочки')) {
    return { kind: 'seated', label: 'Поза сидя' };
  }

  return { kind: 'standing', label: 'Поза стоя' };
}

function normalizeZoneKey(zone: string): string {
  if (zone === 'neck-front' || zone === 'neck-back') return 'neck';
  if (zone === 'upper-back') return 'upper_back';
  if (zone === 'lower-back') return 'lower_back';
  return zone;
}

/** Mini anatomical silhouette with pulsing active zones */
function MiniBodySilhouette({
  zones,
  accentHex,
  accentLight,
}: {
  zones: string[];
  accentHex: string;
  accentLight: string;
}) {
  const normalized = zones.map(normalizeZoneKey);
  const activeSet = new Set(normalized);
  const primaryZone = normalized[0] ?? 'lower_back';
  const showBack = BACK_PREFERRED_ZONES.has(primaryZone);

  const hasZone = (key: string) => activeSet.has(key);

  const zonePaths: { key: string; paths: string[] }[] = showBack
    ? [
        {
          key: 'neck',
          paths: ['M 44,24 Q 50,26 56,24 L 58,34 Q 50,37 42,34 Z'],
        },
        {
          key: 'shoulders',
          paths: [
            'M 64,37 C 70,38 74,42 75,49 C 72,52 67,51 64,47 Z',
            'M 36,37 C 30,38 26,42 25,49 C 28,52 33,51 36,47 Z',
          ],
        },
        {
          key: 'upper_back',
          paths: [
            'M 40,36 Q 50,39 60,36 C 66,38 69,44 68,53 C 66,61 63,68 60,72 Q 50,75 40,72 C 37,68 34,61 32,53 C 31,44 34,38 40,36 Z',
          ],
        },
        {
          key: 'chest',
          paths: [
            'M 40,42 Q 50,44 60,42 C 63,49 62,57 59,62 Q 50,65 41,62 C 38,57 37,49 40,42 Z',
          ],
        },
        {
          key: 'lower_back',
          paths: [
            'M 40,74 Q 50,77 60,74 C 61,81 62,87 63,92 Q 50,96 37,92 C 38,87 39,81 40,74 Z',
          ],
        },
        {
          key: 'abs',
          paths: [
            'M 41,72 Q 50,75 59,72 C 60,81 59,89 58,95 Q 50,98 42,95 C 41,89 40,81 41,72 Z',
          ],
        },
        {
          key: 'glutes',
          paths: [
            'M 50.8,95 C 55,95 61,94 64,95 C 67,101 67,110 64,117 C 60,120 54,119 51,115 Z',
            'M 49.2,95 C 45,95 39,94 36,95 C 33,101 33,110 36,117 C 40,120 46,119 49,115 Z',
          ],
        },
        {
          key: 'hips',
          paths: [
            'M 62,90 C 66,94 68,101 67,109 C 64,112 59,112 57,107 C 58,101 60,95 62,90 Z',
            'M 38,90 C 34,94 32,101 33,109 C 36,112 41,112 43,107 C 42,101 40,95 38,90 Z',
          ],
        },
        {
          key: 'hamstrings',
          paths: [
            'M 52,118 C 56,120 62,120 65,118 C 65,129 63,141 61,150 C 58,152 55,152 53,150 C 52,140 52,129 52,118 Z',
            'M 48,118 C 44,120 38,120 35,118 C 35,129 37,141 39,150 C 42,152 45,152 47,150 C 48,140 48,129 48,118 Z',
          ],
        },
        {
          key: 'quads',
          paths: [
            'M 52,118 C 56,120 62,120 65,118 C 65,129 63,141 61,150 C 58,152 55,152 53,150 Z',
            'M 48,118 C 44,120 38,120 35,118 C 35,129 37,141 39,150 C 42,152 45,152 47,150 Z',
          ],
        },
        {
          key: 'knees',
          paths: [
            'M 53,151 C 56,149 60,149 62,151 C 63,156 62,161 60,164 C 57,165 54,165 53,163 Z',
            'M 47,151 C 44,149 40,149 38,151 C 37,156 38,161 40,164 C 43,165 46,165 47,163 Z',
          ],
        },
        {
          key: 'calves',
          paths: [
            'M 53,164 C 56,162 60,162 62,164 C 64,171 63,181 60,192 C 58,194 55,194 54,192 C 53,182 52,172 53,164 Z',
            'M 47,164 C 44,162 40,162 38,164 C 36,171 37,181 40,192 C 42,194 45,194 46,192 C 47,182 48,172 47,164 Z',
          ],
        },
        {
          key: 'feet',
          paths: [
            'M 54,194 L 60,194 C 62,199 64,203 63,206 C 61,208 55,208 53,205 Z',
            'M 46,194 L 40,194 C 38,199 36,203 37,206 C 39,208 45,208 47,205 Z',
          ],
        },
      ]
    : [
        {
          key: 'neck',
          paths: ['M 44,26 Q 50,29 56,26 L 58,36 Q 50,40 42,36 Z'],
        },
        {
          key: 'shoulders',
          paths: [
            'M 63,38 C 69,39 74,42 75,49 C 76,53 75,58 73,61 C 69,60 66,57 64,53 Z',
            'M 37,38 C 31,39 26,42 25,49 C 24,53 25,58 27,61 C 31,60 34,57 36,53 Z',
          ],
        },
        {
          key: 'chest',
          paths: [
            'M 50.8,41 C 56,40 62,40 64,44 C 66,49 66,56 63,60 C 60,63 54,63 50.8,60 Z',
            'M 49.2,41 C 44,40 38,40 36,44 C 34,49 34,56 37,60 C 40,63 46,63 49.2,60 Z',
          ],
        },
        {
          key: 'upper_back',
          paths: [
            'M 40,39 Q 50,42 60,39 C 65,45 64,55 61,62 Q 50,65 39,62 C 36,55 35,45 40,39 Z',
          ],
        },
        {
          key: 'abs',
          paths: [
            'M 40,64 Q 50,67 60,64 C 61,73 60,84 59,92 C 57,98 54,101 50,102 C 46,101 43,98 41,92 C 40,84 39,73 40,64 Z',
          ],
        },
        {
          key: 'lower_back',
          paths: [
            'M 41,78 Q 50,81 59,78 C 60,86 61,93 61,98 Q 50,101 39,98 C 39,93 40,86 41,78 Z',
          ],
        },
        {
          key: 'hips',
          paths: [
            'M 62,90 C 66,94 68,101 67,109 C 65,113 61,114 57,111 C 55,107 55,101 58,96 Z',
            'M 38,90 C 34,94 32,101 33,109 C 35,113 39,114 43,111 C 45,107 45,101 42,96 Z',
          ],
        },
        {
          key: 'glutes',
          paths: [
            'M 52,96 C 58,96 65,97 67,104 C 67,111 63,116 57,116 C 53,115 51,108 52,96 Z',
            'M 48,96 C 42,96 35,97 33,104 C 33,111 37,116 43,116 C 47,115 49,108 48,96 Z',
          ],
        },
        {
          key: 'quads',
          paths: [
            'M 52,114 C 57,116 63,115 67,111 C 67,124 64,138 62,150 C 59,152 55,152 53,149 C 52,138 51,126 52,114 Z',
            'M 48,114 C 43,116 37,115 33,111 C 33,124 36,138 38,150 C 41,152 45,152 47,149 C 48,138 49,126 48,114 Z',
          ],
        },
        {
          key: 'hamstrings',
          paths: [
            'M 52,115 C 57,117 63,116 66,113 C 66,125 64,139 62,150 C 59,152 55,152 53,149 Z',
            'M 48,115 C 43,117 37,116 34,113 C 34,125 36,139 38,150 C 41,152 45,152 47,149 Z',
          ],
        },
        {
          key: 'knees',
          paths: [
            'M 53,152 C 56,150 60,150 62,152 C 63,157 62,162 60,165 C 57,167 54,167 53,165 Z',
            'M 47,152 C 44,150 40,150 38,152 C 37,157 38,162 40,165 C 43,167 46,167 47,165 Z',
          ],
        },
        {
          key: 'calves',
          paths: [
            'M 53,167 C 56,165 60,165 62,167 C 64,174 63,183 60,193 C 58,195 55,195 54,193 Z',
            'M 47,167 C 44,165 40,165 38,167 C 36,174 37,183 40,193 C 42,195 45,195 46,193 Z',
          ],
        },
        {
          key: 'feet',
          paths: [
            'M 54,194 L 60,194 C 62,199 65,203 65,206 C 65,209 59,210 55,209 C 53,208 53,202 54,194 Z',
            'M 46,194 L 40,194 C 38,199 35,203 35,206 C 35,209 41,210 45,209 C 47,208 47,202 46,194 Z',
          ],
        },
      ];

  const primaryLabel = ZONE_LABELS_RU[primaryZone] ?? 'Зона';

  return (
    <div className="flex flex-col items-center justify-center">
      <svg
        viewBox="0 0 100 216"
        className="h-[132px] w-auto select-none overflow-visible"
        aria-label={`Активная зона: ${primaryLabel}`}
      >
        {/* Base mini anatomical silhouette */}
        <g
          fill="var(--bf-mini-body-fill)"
          stroke="var(--bf-mini-body-stroke)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        >
          {/* Head */}
          <path d="M 50,4 C 55.8,4 59,8.4 58.6,14.5 C 58.2,20.4 55.2,25.5 50,26.8 C 44.8,25.5 41.8,20.4 41.4,14.5 C 41,8.4 44.2,4 50,4 Z" />
          {/* Body */}
          <path d="M 45,25 L 55,25 C 55.2,30 56,33.5 58,35.5 C 62,37.5 69,38.5 73.5,41.5 C 77,44 78.2,49 78.5,55.5 C 79,64 80.5,73 82,82 C 83.2,90 85,99 85.5,107 C 87,112 87,118 85,121.5 C 83.8,123 81.8,122 81.4,119 C 80.6,116.5 79.4,114.5 79.4,111.5 C 78.2,103 76,94 74.5,85 C 73,77 71,69 69,62 C 68,68 67,75 65.8,82 C 65,86 65.4,89.5 66.8,93.5 C 68.5,98.5 70.2,104 69.8,111 C 69.5,124 67.5,139 65.2,152 C 64.5,156 64,159 64,162 C 64,167 65.6,173 65,179.5 C 64.2,187 62.2,194.5 61.2,201 C 63,204.5 65.5,207.5 65.5,210 C 65.5,212 62.5,213 58.8,212.8 C 55.5,212.5 53.5,210.8 53.5,208 C 53.5,205 54.5,202 55,199.5 C 54,193 52.5,185.5 52.5,178 C 52.5,171.5 53.6,166 53.8,161.5 C 53.8,155 52.8,143 51.5,130 C 50.8,123 50.4,117.5 50,117.5 C 49.6,117.5 49.2,123 48.5,130 C 47.2,143 46.2,155 46.2,161.5 C 46.4,166 47.5,171.5 47.5,178 C 47.5,185.5 46,193 45,199.5 C 45.5,202 46.5,205 46.5,208 C 46.5,210.8 44.5,212.5 41.2,212.8 C 37.5,213 34.5,212 34.5,210 C 34.5,207.5 37,204.5 38.8,201 C 37.8,194.5 35.8,187 35,179.5 C 34.4,173 36,167 36,162 C 36,159 35.5,156 34.8,152 C 32.5,139 30.5,124 30.2,111 C 29.8,104 31.5,98.5 33.2,93.5 C 34.6,89.5 35,86 34.2,82 C 33,75 32,68 31,62 C 29,69 27,77 25.5,85 C 24,94 21.8,103 20.6,111.5 C 20.6,114.5 19.4,116.5 18.6,119 C 18.2,122 16.2,123 15,121.5 C 13,118 13,112 14.5,107 C 15,99 16.8,90 18,82 C 19.5,73 21,64 21.5,55.5 C 21.8,49 23,44 26.5,41.5 C 31,38.5 38,37.5 42,35.5 C 44,33.5 44.8,30 45,25 Z" />
        </g>

        {/* Subtle midline orientation hint */}
        {showBack && (
          <line
            x1="50"
            y1="34"
            x2="50"
            y2="94"
            stroke="var(--bf-mini-body-stroke)"
            strokeWidth="1"
            strokeDasharray="2 2.5"
          />
        )}

        {/* Pulsing active target zones */}
        {zonePaths
          .filter((item) => hasZone(item.key))
          .map((item) => (
            <g key={item.key}>
              {item.paths.map((d, idx) => (
                <g key={idx}>
                  <path
                    d={d}
                    fill={accentLight}
                    className="bf-anim-zone-halo"
                  />
                  <path
                    d={d}
                    fill={accentHex}
                    stroke={accentHex}
                    strokeWidth="0.9"
                    strokeLinejoin="round"
                    className="bf-anim-zone"
                  />
                </g>
              ))}
            </g>
          ))}
      </svg>

      <span className="mt-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">
        {showBack ? 'Сзади' : 'Спереди'} · {primaryLabel}
      </span>
    </div>
  );
}

/** Animated schematic posture figure automatically matched to exercise name */
function PostureSilhouette({
  posture,
  accentHex,
  accentSoftBg,
}: {
  posture: PostureKind;
  accentHex: string;
  accentSoftBg: string;
}) {
  return (
    <svg
      viewBox="0 0 160 120"
      className="w-[144px] h-[108px] select-none overflow-visible"
      aria-hidden="true"
    >
      {/* Subtle floor / mat line */}
      <line
        x1="14"
        y1="104"
        x2="146"
        y2="104"
        stroke="var(--bf-pose-mat)"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {posture === 'lying' && (
        <g>
          {/* Soft motion arc above body */}
          <path
            d="M 52,58 Q 84,42 116,58"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.5"
            strokeDasharray="3 3.5"
            opacity="0.45"
          />
          <g className="bf-anim-pose-lift">
            {/* Head resting on mat */}
            <circle
              cx="32"
              cy="87"
              r="9.5"
              fill={accentSoftBg}
              stroke={accentHex}
              strokeWidth="2.5"
            />
            {/* Torso */}
            <path
              d="M 43,92 L 88,92"
              stroke="var(--bf-pose-limb)"
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            {/* Arm resting / extending */}
            <path
              d="M 53,91 L 78,81"
              stroke={accentHex}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Bent legs / gentle lift */}
            <path
              d="M 88,92 L 109,70 L 128,96"
              fill="none"
              stroke="var(--bf-pose-limb)"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Knee joint highlight */}
            <circle cx="109" cy="70" r="3.5" fill={accentHex} />
          </g>
        </g>
      )}

      {posture === 'seated' && (
        <g>
          {/* Soft motion arc around upper body */}
          <path
            d="M 46,36 Q 80,18 114,36"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.5"
            strokeDasharray="3 3.5"
            opacity="0.45"
          />
          {/* Legs seated cleanly on floor */}
          <path
            d="M 74,95 L 104,95 L 120,100"
            fill="none"
            stroke="var(--bf-pose-limb)"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 74,95 L 54,99"
            stroke="var(--bf-pose-limb-muted)"
            strokeWidth="6"
            strokeLinecap="round"
          />
          {/* Animated upper torso & head */}
          <g className="bf-anim-pose-sway">
            <path
              d="M 74,94 L 74,52"
              stroke="var(--bf-pose-limb)"
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            <circle
              cx="74"
              cy="34"
              r="10"
              fill={accentSoftBg}
              stroke={accentHex}
              strokeWidth="2.5"
            />
            {/* Arms slightly open / mobilizing */}
            <path
              d="M 74,58 L 95,69 L 108,61"
              fill="none"
              stroke={accentHex}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 74,58 L 56,72"
              fill="none"
              stroke="var(--bf-pose-limb-muted)"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </g>
        </g>
      )}

      {posture === 'quadruped' && (
        <g>
          {/* Soft vertical breathing/arch indicator */}
          <path
            d="M 62,40 Q 82,28 102,40"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.5"
            strokeDasharray="3 3.5"
            opacity="0.45"
          />
          <g className="bf-anim-pose-arch">
            {/* Head */}
            <circle
              cx="42"
              cy="56"
              r="9.5"
              fill={accentSoftBg}
              stroke={accentHex}
              strokeWidth="2.5"
            />
            {/* Spine (gentle cat-cow curve) */}
            <path
              d="M 53,61 Q 78,52 103,63"
              fill="none"
              stroke={accentHex}
              strokeWidth="7"
              strokeLinecap="round"
            />
            {/* Arms planted on mat */}
            <path
              d="M 56,63 L 52,100"
              stroke="var(--bf-pose-limb)"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            {/* Thighs & shins on mat */}
            <path
              d="M 103,63 L 103,99 L 128,99"
              fill="none"
              stroke="var(--bf-pose-limb)"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>
      )}

      {posture === 'standing' && (
        <g>
          {/* Subtle vertical flow arrows/arc */}
          <path
            d="M 52,32 Q 80,18 108,32"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.5"
            strokeDasharray="3 3.5"
            opacity="0.45"
          />
          <g className="bf-anim-pose-bob">
            {/* Head */}
            <circle
              cx="80"
              cy="24"
              r="9.5"
              fill={accentSoftBg}
              stroke={accentHex}
              strokeWidth="2.5"
            />
            {/* Torso */}
            <path
              d="M 80,36 L 80,68"
              stroke="var(--bf-pose-limb)"
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            {/* Arms */}
            <path
              d="M 80,43 L 61,55 L 55,66"
              fill="none"
              stroke={accentHex}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 80,43 L 99,55 L 105,66"
              fill="none"
              stroke={accentHex}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Legs in athletic stance */}
            <path
              d="M 80,68 L 69,85 L 67,101"
              fill="none"
              stroke="var(--bf-pose-limb)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 80,68 L 91,85 L 93,101"
              fill="none"
              stroke="var(--bf-pose-limb)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>
      )}
    </svg>
  );
}

export function ExerciseVisualCard({
  exercise,
  mode,
  isPaused,
  currentSet = 1,
  totalSets = 3,
  embedded = false,
}: ExerciseVisualCardProps) {
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'exhale'>('inhale');
  const elapsedMsRef = useRef(0);

  const resolvedMode = mode ?? exercise.mode;
  const theme = MODE_THEMES[resolvedMode];
  const isFitness = resolvedMode === 'fitness';
  const accentStrong =
    resolvedMode === 'sos'
      ? '#EA580C'
      : resolvedMode === 'stretch'
        ? '#059669'
        : '#2563EB';
  const accentText =
    resolvedMode === 'sos'
      ? 'var(--bf-sos-text)'
      : resolvedMode === 'stretch'
        ? 'var(--bf-stretch-text)'
        : 'var(--bf-fitness-text)';

  const posture = detectPosture(exercise.name);

  // Reset breathing cycle whenever exercise changes
  useEffect(() => {
    elapsedMsRef.current = 0;
    setBreathPhase('inhale');
  }, [exercise.id]);

  // Smooth 4-second breathing cue switcher that pauses accurately when isPaused is true
  useEffect(() => {
    if (isFitness || isPaused || exercise.mediaUrl) return;

    const tickMs = 200;
    const intervalId = window.setInterval(() => {
      elapsedMsRef.current += tickMs;
      const cyclePos = elapsedMsRef.current % 8000;
      const nextPhase = cyclePos < 4000 ? 'inhale' : 'exhale';
      setBreathPhase((prev) => (prev === nextPhase ? prev : nextPhase));
    }, tickMs);

    return () => window.clearInterval(intervalId);
  }, [isFitness, isPaused, exercise.mediaUrl, exercise.id]);

  // Render real video/GIF seamlessly when mediaUrl is provided in the future
  if (exercise.mediaUrl) {
    const isVideo = /\.(mp4|webm|ogg)(\?|$)/i.test(exercise.mediaUrl);
    return (
      <div className="relative w-full aspect-[4/3] rounded-[22px] border border-slate-200/80 dark:border-slate-700/80 overflow-hidden bg-slate-100 dark:bg-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        {isVideo ? (
          <video
            src={exercise.mediaUrl}
            autoPlay={!isPaused}
            loop
            muted
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <img
            src={exercise.mediaUrl}
            alt={exercise.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden bg-[var(--bf-surface)] flex flex-col justify-between px-2.5 py-2 ${
        embedded
          ? 'h-full'
          : 'aspect-[4/3] rounded-[22px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_14px_rgba(15,23,42,0.04)]'
      } ${isPaused ? 'bf-paused' : ''}`}
      style={{
        backgroundImage: `radial-gradient(circle at 22% 38%, ${theme.hexSoftBg} 0%, transparent 56%), linear-gradient(180deg, var(--bf-visual-top) 0%, var(--bf-visual-mid) 55%, var(--bf-visual-bottom) 100%)`,
      }}
    >
      {/* Top 2-column Interactive Stage: Mini Body Silhouette (Left) + Posture Silhouette (Right) */}
      <div className="flex-1 grid grid-cols-12 items-center gap-2 min-h-0">
        {/* Left: Mini body silhouette with pulsing target zones */}
        <div className="col-span-5 flex items-center justify-center border-r border-slate-200/70 dark:border-slate-700/70 pr-2">
          <MiniBodySilhouette
            zones={exercise.zone}
            accentHex={theme.hex}
            accentLight={theme.hexLight}
          />
        </div>

        {/* Right: Animated schematic base posture */}
        <div className="col-span-7 flex flex-col items-center justify-center pl-1">
          <PostureSilhouette
            posture={posture.kind}
            accentHex={accentStrong}
            accentSoftBg={theme.hexSoftBg}
          />
          <span className="mt-1 text-[11.5px] font-bold text-slate-600 dark:text-slate-300">
            {posture.label}
          </span>
        </div>
      </div>

      {/* Bottom Indicator Bar: Breathing guide (SOS/Stretch) OR Sets/Reps badge (Fitness) */}
      <div className="pt-2.5 mt-1 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center">
        {isFitness ? (
          <div
            className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-2xl border"
            style={{
              backgroundColor: theme.hexSoftBg,
              borderColor: theme.hexLight,
            }}
          >
            <Dumbbell
              className="w-4 h-4 shrink-0"
              style={{ color: accentStrong }}
              strokeWidth={2.3}
            />
            <span
              className="text-[15px] font-extrabold tabular-nums tracking-tight"
              style={{ color: accentText }}
            >
              {exercise.reps ?? '3 x 12'}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-[12px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
              <Repeat className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" strokeWidth={2.2} />
              Подход {currentSet}/{totalSets}
            </span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-3">
            {/* Pulsing breathing circle */}
            <div className="relative w-7 h-7 flex items-center justify-center shrink-0">
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full bf-anim-breath-ring"
                style={{ backgroundColor: theme.hexLight }}
              />
              <span
                aria-hidden="true"
                className="relative w-3.5 h-3.5 rounded-full bf-anim-breath-orb"
                style={{ backgroundColor: accentStrong }}
              />
            </div>

            <span className="text-[13px] font-bold text-slate-700 dark:text-slate-200 min-w-[128px]">
              {isPaused
                ? 'На паузе'
                : breathPhase === 'inhale'
                  ? 'Плавный вдох...'
                  : 'Мягкий выдох...'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export const ExerciseVisualizer = ExerciseVisualCard;
