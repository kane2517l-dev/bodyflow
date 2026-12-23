import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, ArrowRight, RotateCcw } from 'lucide-react';
import {
  BACK_ZONES,
  BodySide,
  BodyZone,
  FRONT_ZONES,
  MODE_THEMES,
  ZONE_SELECTION_LIMIT,
  WorkoutMode,
} from '../types/workout';
import { getZoneWorkoutCount } from '../utils/storage';

interface BodyMapProps {
  mode: WorkoutMode;
  tourStep?: number | null;
  side: BodySide;
  selectedZoneId: string | null;
  selectedZones: BodyZone[];
  areQuickScenariosVisible?: boolean;
  zoneLimitNotice?: { message: string; id: number } | null;
  onBuildSelection: () => void;
  zoneWorkoutCounts?: Record<string, number>;
  onChangeSide: (side: BodySide) => void;
  onSelectZone: (zone: BodyZone) => void;
  onOpenZoneExercises?: (zone: BodyZone) => void;
  onResetSelection: () => void;
  onOpenQuickScenarios: () => void;
}

interface ZoneSvgSpec {
  id: string;
  paths: string[];
  labelSide: 'left' | 'right';
  labelY: number;
  anchorX: number;
  anchorY: number;
}

/**
 * Anatomically proportional 7.75-head unisex athletic silhouette
 * ViewBox: 0 0 360 472 (center symmetry axis x = 180)
 */
const HEAD_FRONT_PATH =
  'M 180,12 ' +
  'C 192.5,12 199.5,21 199,34.5 ' +
  'C 198.5,45 195.5,54.5 190,61.5 ' +
  'C 186.5,66 183.5,68.5 180,69 ' +
  'C 176.5,68.5 173.5,66 170,61.5 ' +
  'C 164.5,54.5 161.5,45 161,34.5 ' +
  'C 160.5,21 167.5,12 180,12 Z';

const HEAD_BACK_PATH =
  'M 180,12 ' +
  'C 193,12 200,21 199.5,35 ' +
  'C 199,45.5 195,54.5 190,60 ' +
  'C 187,63 183.5,64.5 180,64.5 ' +
  'C 176.5,64.5 173,63 170,60 ' +
  'C 165,54.5 161,45.5 160.5,35 ' +
  'C 160,21 167,12 180,12 Z';

const EARS_PATH =
  'M 161,33.5 C 158.2,33.5 157.5,38 158.2,42 C 158.8,45 160.4,46.5 161.8,46 ' +
  'M 199,33.5 C 201.8,33.5 202.5,38 201.8,42 C 201.2,45 199.6,46.5 198.2,46';

const BODY_SILHOUETTE_FRONT =
  'M 169,62 L 191,62 ' +
  'C 191,73 192.5,81 197,85.5 ' +
  'C 206,90 221,92 231,98 ' +
  'C 239,103 242,114 242.5,127 ' +
  'C 243,144 246,162 248.5,180 ' +
  'C 251,196 254.5,214 256,232 ' +
  'C 259,241 260,253 257,262 ' +
  'C 255.5,266 252.5,267.5 250,265.5 ' +
  'C 248.5,264 248,259 247.5,254 ' +
  'C 246,251 243.5,248 242.5,244 ' +
  'C 242,241 243.5,237 245,233 ' +
  'C 241.5,216 237,198 234,182 ' +
  'C 231,166 227,150 222.5,136 ' +
  'C 220,148 218,162 215.5,176 ' +
  'C 214,184 214.5,191 217,199 ' +
  'C 220.5,210 224.5,221 224,236 ' +
  'C 223.5,264 219.5,298 214,328 ' +
  'C 212.5,336 211,343 211,350 ' +
  'C 211,360 214.5,372 213.5,386 ' +
  'C 212,402 207.5,418 205.5,432 ' +
  'C 209.5,440 215.5,447 216,452.5 ' +
  'C 216.5,457 210,460 202,459.5 ' +
  'C 194.5,459 190,455.5 190,449.5 ' +
  'C 190,442.5 192.5,436 193,430 ' +
  'C 191,416 187.5,400 187.5,384 ' +
  'C 187.5,370 190,358 190.5,348 ' +
  'C 190.5,334 188,308 185,280 ' +
  'C 183.5,266 182.5,255 182,250 ' +
  'C 181.5,248 180.8,247.5 180,247.5 ' +
  'C 179.2,247.5 178.5,248 178,250 ' +
  'C 177.5,255 176.5,266 175,280 ' +
  'C 172,308 169.5,334 169.5,348 ' +
  'C 170,358 172.5,370 172.5,384 ' +
  'C 172.5,400 169,416 167,430 ' +
  'C 167.5,436 170,442.5 170,449.5 ' +
  'C 170,455.5 165.5,459 158,459.5 ' +
  'C 150,460 143.5,457 144,452.5 ' +
  'C 144.5,447 150.5,440 154.5,432 ' +
  'C 152.5,418 148,402 146.5,386 ' +
  'C 145.5,372 149,360 149,350 ' +
  'C 149,343 147.5,336 146,328 ' +
  'C 140.5,298 136.5,264 136,236 ' +
  'C 135.5,221 139.5,210 143,199 ' +
  'C 145.5,191 146,184 144.5,176 ' +
  'C 142,162 140,148 137.5,136 ' +
  'C 133,150 129,166 126,182 ' +
  'C 123,198 118.5,216 115,233 ' +
  'C 116.5,237 118,241 117.5,244 ' +
  'C 116.5,248 114,251 112.5,254 ' +
  'C 112,259 111.5,264 110,265.5 ' +
  'C 107.5,267.5 104.5,266 103,262 ' +
  'C 100,253 101,241 104,232 ' +
  'C 105.5,214 109,196 111.5,180 ' +
  'C 114,162 117,144 117.5,127 ' +
  'C 118,114 121,103 129,98 ' +
  'C 139,92 154,90 163,85.5 ' +
  'C 167.5,81 169,73 169,62 Z';

const BODY_SILHOUETTE_BACK =
  'M 169,58 L 191,58 ' +
  'C 191,71 193,80 198,85 ' +
  'C 207,89.5 221.5,92 231,98 ' +
  'C 239,103 242,114 242.5,127 ' +
  'C 243,144 246,162 248.5,180 ' +
  'C 251,196 254.5,214 256,232 ' +
  'C 259,241 260,253 257,262 ' +
  'C 255.5,266 252.5,267.5 250,265.5 ' +
  'C 248.5,264 248,259 247.5,254 ' +
  'C 246,251 243.5,248 242.5,244 ' +
  'C 242,241 243.5,237 245,233 ' +
  'C 241.5,216 237,198 234,182 ' +
  'C 231,166 227,150 222.5,136 ' +
  'C 220,148 218,162 215.5,176 ' +
  'C 214,184 214.5,191 217,199 ' +
  'C 220.5,210 224.5,221 224,236 ' +
  'C 223.5,264 219.5,298 214,328 ' +
  'C 212.5,336 211,343 211,350 ' +
  'C 211,360 214.5,372 213.5,386 ' +
  'C 212,402 207.5,418 205.5,432 ' +
  'C 206.5,440 208.5,447 207.5,452.5 ' +
  'C 206,456.5 201.5,458 197.5,457.5 ' +
  'C 193,457 190.5,453 191,447 ' +
  'C 191.5,441 192.5,435 193,430 ' +
  'C 191,416 187.5,400 187.5,384 ' +
  'C 187.5,370 190,358 190.5,348 ' +
  'C 190.5,334 188,308 185,280 ' +
  'C 183.5,266 182.5,255 182,250 ' +
  'C 181.5,248 180.8,247.5 180,247.5 ' +
  'C 179.2,247.5 178.5,248 178,250 ' +
  'C 177.5,255 176.5,266 175,280 ' +
  'C 172,308 169.5,334 169.5,348 ' +
  'C 170,358 172.5,370 172.5,384 ' +
  'C 172.5,400 169,416 167,430 ' +
  'C 167.5,435 168.5,441 169,447 ' +
  'C 169.5,453 167,457 162.5,457.5 ' +
  'C 158.5,458 154,456.5 152.5,452.5 ' +
  'C 151.5,447 153.5,440 154.5,432 ' +
  'C 152.5,418 148,402 146.5,386 ' +
  'C 145.5,372 149,360 149,350 ' +
  'C 149,343 147.5,336 146,328 ' +
  'C 140.5,298 136.5,264 136,236 ' +
  'C 135.5,221 139.5,210 143,199 ' +
  'C 145.5,191 146,184 144.5,176 ' +
  'C 142,162 140,148 137.5,136 ' +
  'C 133,150 129,166 126,182 ' +
  'C 123,198 118.5,216 115,233 ' +
  'C 116.5,237 118,241 117.5,244 ' +
  'C 116.5,248 114,251 112.5,254 ' +
  'C 112,259 111.5,264 110,265.5 ' +
  'C 107.5,267.5 104.5,266 103,262 ' +
  'C 100,253 101,241 104,232 ' +
  'C 105.5,214 109,196 111.5,180 ' +
  'C 114,162 117,144 117.5,127 ' +
  'C 118,114 121,103 129,98 ' +
  'C 138.5,92 153,89.5 162,85 ' +
  'C 167,80 169,71 169,58 Z';

const FRONT_ZONE_SPECS: ZoneSvgSpec[] = [
  {
    id: 'neck-front',
    paths: [
      'M 171,67 Q 180,72.5 189,67 L 194.5,87.5 Q 180,95.5 165.5,87.5 Z',
    ],
    labelSide: 'left',
    labelY: 77,
    anchorX: 171,
    anchorY: 77,
  },
  {
    id: 'shoulders',
    paths: [
      'M 212,94 C 222.5,94.5 232.5,98.5 237.5,107 C 241,114 241,126 238,136 C 232,135 225.5,131 221.5,125 C 218.5,114 215.5,103 212,94 Z',
      'M 148,94 C 137.5,94.5 127.5,98.5 122.5,107 C 119,114 119,126 122,136 C 128,135 134.5,131 138.5,125 C 141.5,114 144.5,103 148,94 Z',
    ],
    labelSide: 'right',
    labelY: 108,
    anchorX: 230,
    anchorY: 108,
  },
  {
    id: 'chest',
    paths: [
      'M 181.5,99 C 192,98 205,97 211.5,102 C 216.5,111 217.5,124 214,134.5 C 209,141.5 194,142.5 181.5,136 Z',
      'M 178.5,99 C 168,98 155,97 148.5,102 C 143.5,111 142.5,124 146,134.5 C 151,141.5 166,142.5 178.5,136 Z',
    ],
    labelSide: 'left',
    labelY: 122,
    anchorX: 160,
    anchorY: 122,
  },
  {
    id: 'abs',
    paths: [
      'M 157,145 Q 180,149 203,145 C 205.5,161 205,179 202.5,198 C 200,212 191,222 180,224.5 C 169,222 160,212 157.5,198 C 155,179 154.5,161 157,145 Z',
    ],
    labelSide: 'right',
    labelY: 180,
    anchorX: 196,
    anchorY: 180,
  },
  {
    id: 'hips',
    paths: [
      'M 214.5,204 C 220,213 222.5,226 221.5,241 C 219.5,250 211,253.5 201,250 C 195,244 193,234 195.5,225 C 203,220 210.5,213 214.5,204 Z',
      'M 145.5,204 C 140,213 137.5,226 138.5,241 C 140.5,250 149,253.5 159,250 C 165,244 167,234 164.5,225 C 157,220 149.5,213 145.5,204 Z',
    ],
    labelSide: 'left',
    labelY: 228,
    anchorX: 150,
    anchorY: 228,
  },
  {
    id: 'quads',
    paths: [
      'M 186,257 C 196,261 210,259 220.5,251 C 220,277 216,306 211.5,331 C 205,335 196,335 191.5,330 C 189,306 186,280 186,257 Z',
      'M 174,257 C 164,261 150,259 139.5,251 C 140,277 144,306 148.5,331 C 155,335 164,335 168.5,330 C 171,306 174,280 174,257 Z',
    ],
    labelSide: 'right',
    labelY: 294,
    anchorX: 205,
    anchorY: 294,
  },
  {
    id: 'knees',
    paths: [
      'M 192,337 C 197,333.5 205,333.5 209.5,337 C 211,346 210.5,356 208.5,363.5 C 203.5,367 196.5,367 192,363.5 C 190,356 190,346 192,337 Z',
      'M 168,337 C 163,333.5 155,333.5 150.5,337 C 149,346 149.5,356 151.5,363.5 C 156.5,367 163.5,367 168,363.5 C 170,356 170,346 168,337 Z',
    ],
    labelSide: 'left',
    labelY: 350,
    anchorX: 160,
    anchorY: 350,
  },
  {
    id: 'feet',
    paths: [
      'M 193.5,431 L 205,431 C 208.5,439 214,446 215,451.5 C 215.5,456 209.5,459 202,458.5 C 195,458 191,454.5 191,449 C 191,443 192.5,437 193.5,431 Z',
      'M 166.5,431 L 155,431 C 151.5,439 146,446 145,451.5 C 144.5,456 150.5,459 158,458.5 C 165,458 169,454.5 169,449 C 169,443 167.5,437 166.5,431 Z',
    ],
    labelSide: 'left',
    labelY: 446,
    anchorX: 156,
    anchorY: 446,
  },
];

const BACK_ZONE_SPECS: ZoneSvgSpec[] = [
  {
    id: 'neck-back',
    paths: [
      'M 170,62 Q 180,66 190,62 L 196.5,85 Q 180,91 163.5,85 Z',
    ],
    labelSide: 'left',
    labelY: 74,
    anchorX: 171,
    anchorY: 74,
  },
  {
    id: 'upper-back',
    paths: [
      'M 162,89 Q 180,94 198,89 C 214,91.5 227,98.5 231,111 C 228,131 219.5,152 213,169 Q 180,175 147,169 C 140.5,152 132,131 129,111 C 133,98.5 146,91.5 162,89 Z',
    ],
    labelSide: 'right',
    labelY: 124,
    anchorX: 208,
    anchorY: 124,
  },
  {
    id: 'lower-back',
    paths: [
      'M 150,173.5 Q 180,179.5 210,173.5 C 211,187 213,199 214.5,209.5 Q 180,217 145.5,209.5 C 147,199 149,187 150,173.5 Z',
    ],
    labelSide: 'left',
    labelY: 192,
    anchorX: 162,
    anchorY: 192,
  },
  {
    id: 'glutes',
    paths: [
      'M 181.5,216.5 C 192,216.5 206,213.5 215.5,214 C 222,226 222.5,247 218.5,262 C 209,270.5 192,269.5 182.5,259 C 181.5,245 181.5,230 181.5,216.5 Z',
      'M 178.5,216.5 C 168,216.5 154,213.5 144.5,214 C 138,226 137.5,247 141.5,262 C 151,270.5 168,269.5 177.5,259 C 178.5,245 178.5,230 178.5,216.5 Z',
    ],
    labelSide: 'right',
    labelY: 238,
    anchorX: 207,
    anchorY: 238,
  },
  {
    id: 'hamstrings',
    paths: [
      'M 185,268 C 195,274 209,274 218.5,267 C 218,292 214,319 210.5,340 C 204,344 195.5,344 191.5,340 C 189,317 185.5,291 185,268 Z',
      'M 175,268 C 165,274 151,274 141.5,267 C 142,292 146,319 149.5,340 C 156,344 164.5,344 168.5,340 C 171,317 174.5,291 175,268 Z',
    ],
    labelSide: 'left',
    labelY: 304,
    anchorX: 155,
    anchorY: 304,
  },
  {
    id: 'calves',
    paths: [
      'M 191.5,358 C 197.5,353.5 205.5,353.5 210,358 C 213.5,373 213,393 206.5,419 C 202.5,424 195.5,424 193,419 C 190,398 188.5,375 191.5,358 Z',
      'M 168.5,358 C 162.5,353.5 154.5,353.5 150,358 C 146.5,373 147,393 153.5,419 C 157.5,424 164.5,424 167,419 C 170,398 171.5,375 168.5,358 Z',
    ],
    labelSide: 'right',
    labelY: 388,
    anchorX: 204,
    anchorY: 388,
  },
];

export function BodyMap({
  mode,
  tourStep = null,
  side,
  selectedZones,
  areQuickScenariosVisible = false,
  zoneLimitNotice,
  onBuildSelection,
  zoneWorkoutCounts = {},
  onChangeSide,
  onSelectZone,
  onResetSelection,
  onOpenQuickScenarios,
}: BodyMapProps) {
  const [hoveredZoneId, setHoveredZoneId] = useState<string | null>(null);
  const [pressedZoneId, setPressedZoneId] = useState<string | null>(null);
  const theme = MODE_THEMES[mode];
  const zones = side === 'front' ? FRONT_ZONES : BACK_ZONES;
  const specs = side === 'front' ? FRONT_ZONE_SPECS : BACK_ZONE_SPECS;

  const activeZone =
    zones.find((z) => z.id === hoveredZoneId) ??
    zones.find((z) => selectedZones.some(item => item.id === z.id)) ??
    null;

  const activeZoneCount = activeZone
    ? getZoneWorkoutCount(zoneWorkoutCounts, activeZone.id)
    : 0;

  const handleZoneTap = (zone: BodyZone) => {
    try {
      if (typeof navigator !== 'undefined') {
        navigator.vibrate?.(45);
      }
    } catch {
      // Ignore vibration errors in restricted browsers
    }
    setPressedZoneId(null);
    onSelectZone(zone);
  };

  const activeTextColor =
    mode === 'sos'
      ? 'var(--bf-sos-text)'
      : mode === 'stretch'
        ? 'var(--bf-stretch-text)'
        : 'var(--bf-fitness-text)';

  return (
    <section
      aria-label="Интерактивная карта тела"
      className="bg-white dark:bg-slate-800/90 rounded-[24px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_16px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] px-2.5 pt-2 pb-3 [@media(max-height:700px)_and_(max-width:639px)]:pt-1.5 [@media(max-height:700px)_and_(max-width:639px)]:pb-2.5 sm:px-3.5 sm:pt-3.5 sm:pb-3 transition-colors"
    >
      {/* Top bar inside card: guidance / active zone + Front/Back switcher */}
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 mb-0.5 sm:mb-1 px-0.5">
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500 leading-none mb-0.5 tabular-nums">
            {activeZone
              ? activeZoneCount > 0
                ? `Выбранная зона · выполнено ${activeZoneCount}`
                : 'Выбранная зона'
              : 'Выберите зону на теле'}
          </p>
          <p className="text-[13px] sm:text-[15px] font-bold leading-snug" style={{ color: activeZone ? activeTextColor : 'var(--bf-text-primary)' }}>
            {activeZone?.name ?? theme.description}
          </p>
        </div>

        <div
          role="group"
          aria-label="Сторона тела"
          className="bg-slate-100 dark:bg-slate-900/80 p-0.5 rounded-xl inline-flex items-center shrink-0"
        >
          <button
            type="button"
            onClick={() => onChangeSide('front')}
            aria-pressed={side === 'front'}
            className={`px-2.5 py-1 min-h-11 rounded-[10px] text-xs font-bold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
              side === 'front'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Спереди
          </button>
          <button
            type="button"
            onClick={() => onChangeSide('back')}
            aria-pressed={side === 'back'}
            className={`px-2.5 py-1 min-h-11 rounded-[10px] text-xs font-bold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
              side === 'back'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Сзади
          </button>
        </div>
      </div>

      {/* Interactive 2D SVG Canvas */}
      <div className="relative flex items-center justify-center pb-12">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={side}
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="w-full flex justify-center"
          >
            <div data-tour="body" className={`relative w-full max-w-[298px] min-[390px]:max-w-[309px] sm:max-w-[341px] [@media(max-height:700px)_and_(max-width:639px)]:max-w-[280px] aspect-[328/462] select-none ${tourStep === 0 ? 'max-sm:!w-[min(100%,clamp(190px,calc(71dvh-195px),298px))]' : ''}`} >
              <svg
                viewBox="16 6 328 462"
                className="w-full h-full block overflow-visible"
                role="img"
                aria-label={
                  side === 'front'
                    ? 'Карта тела человека: вид спереди'
                    : 'Карта тела человека: вид сзади'
                }
              >
              <defs>
                <linearGradient id="bodyBaseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="var(--bf-body-grad-start)" />
                  <stop offset="55%" stopColor="var(--bf-body-grad-mid)" />
                  <stop offset="100%" stopColor="var(--bf-body-grad-end)" />
                </linearGradient>
                <radialGradient id="floorShadow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#64748B" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#64748B" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Soft ambient floor shadow */}
              <ellipse cx="180" cy="460" rx="56" ry="6.5" fill="url(#floorShadow)" />

              {/* Base anatomical silhouette */}
              <g pointerEvents="none">
                <path
                  d={side === 'front' ? BODY_SILHOUETTE_FRONT : BODY_SILHOUETTE_BACK}
                  fill="url(#bodyBaseGrad)"
                  stroke="var(--bf-body-stroke)"
                  strokeWidth="1.25"
                  strokeLinejoin="round"
                />
                <path
                  d={EARS_PATH}
                  fill="var(--bf-body-ear)"
                  stroke="var(--bf-body-stroke)"
                  strokeWidth="1.15"
                  strokeLinecap="round"
                />
                <path
                  d={side === 'front' ? HEAD_FRONT_PATH : HEAD_BACK_PATH}
                  fill="url(#bodyBaseGrad)"
                  stroke="var(--bf-body-stroke)"
                  strokeWidth="1.25"
                  strokeLinejoin="round"
                />

                {/* Refined anatomical landmarks */}
                {side === 'front' ? (
                  <g
                    stroke="var(--bf-body-stroke)"
                    strokeWidth="1"
                    fill="none"
                    strokeLinecap="round"
                    opacity="0.85"
                  >
                    {/* Clavicles */}
                    <path d="M 153,95 Q 166.5,99 178,96.5" />
                    <path d="M 207,95 Q 193.5,99 182,96.5" />
                    {/* Subtle sternum & linea alba */}
                    <path d="M 180,104 L 180,192" strokeDasharray="2 3.5" opacity="0.6" />
                    {/* Navel landmark */}
                    <circle cx="180" cy="197" r="1.3" fill="var(--bf-body-stroke)" stroke="none" />
                    {/* Elbow folds */}
                    <path d="M 119,180 Q 123,182 126.5,180" />
                    <path d="M 233.5,180 Q 237,182 241,180" />
                    {/* Ankle malleoli hints */}
                    <path d="M 157,432 Q 161,434 165,432" opacity="0.6" />
                    <path d="M 195,432 Q 199,434 203,432" opacity="0.6" />
                  </g>
                ) : (
                  <g
                    stroke="var(--bf-body-stroke)"
                    strokeWidth="1"
                    fill="none"
                    strokeLinecap="round"
                    opacity="0.85"
                  >
                    {/* Occiput subtle curve */}
                    <path d="M 171,56 Q 180,59 189,56" opacity="0.7" />
                    {/* Spine vertical line */}
                    <path d="M 180,74 L 180,213" strokeDasharray="2.5 3.5" />
                    {/* Shoulder blade hints */}
                    <path d="M 154,116 Q 162,130 165,146" opacity="0.65" />
                    <path d="M 206,116 Q 198,130 195,146" opacity="0.65" />
                    {/* Popliteal (back of knee) creases */}
                    <path d="M 151,349 Q 160,351 168.5,349" />
                    <path d="M 191.5,349 Q 200,351 209,349" />
                    {/* Achilles tendons */}
                    <path d="M 160.5,424 L 160.5,446" opacity="0.65" />
                    <path d="M 199.5,424 L 199.5,446" opacity="0.65" />
                  </g>
                )}
              </g>

              {/* Interactive clickable anatomical zones + leader callouts */}
              {specs.map((spec) => {
                const zone = zones.find((z) => z.id === spec.id);
                if (!zone) return null;

                const zoneCount = getZoneWorkoutCount(
                  zoneWorkoutCounts,
                  zone.id
                );
                const isWorked = zoneCount > 0;
                const isHovered = hoveredZoneId === zone.id;
                const isSelected = selectedZones.some(item => item.id === zone.id);
                const isHighlighted = isHovered || isSelected;

                const fillColor = isSelected
                  ? theme.hex
                  : isHovered
                    ? theme.hexLight
                    : isWorked
                      ? theme.hexLight
                      : 'var(--bf-zone-fill)';

                const fillOpacity = isSelected
                  ? 0.85
                  : isHovered
                    ? 1
                    : isWorked
                      ? 0.55
                      : 0.72;

                const strokeColor = isHighlighted
                  ? theme.hex
                  : isWorked
                    ? theme.hex
                    : 'var(--bf-zone-stroke)';
                const strokeOpacity = isHighlighted
                  ? 1
                  : isWorked
                    ? 0.55
                    : 0.45;
                const strokeWidth = isHighlighted ? 1.65 : isWorked ? 1.15 : 1;

                const isLeft = spec.labelSide === 'left';
                const lineStartX = isLeft ? 98 : 262;
                const isPressed = pressedZoneId === zone.id;

                return (
                  <g
                    key={zone.id}
                    role="button"
                    tabIndex={-1}
                    aria-label={
                      isWorked
                        ? `Выбрать зону: ${zone.name} (выполнено тренировок: ${zoneCount})`
                        : `Выбрать зону: ${zone.name}`
                    }
                    aria-pressed={isSelected}
                    className={`cursor-pointer outline-none group origin-center [transform-box:fill-box] transition-transform duration-150 active:scale-[0.98] ${
                      isPressed ? 'scale-[0.98]' : ''
                    }`}
                    onMouseEnter={() => setHoveredZoneId(zone.id)}
                    onMouseLeave={() => {
                      setHoveredZoneId(null);
                      setPressedZoneId(null);
                    }}
                    onPointerDown={() => setPressedZoneId(zone.id)}
                    onPointerUp={() => setPressedZoneId(null)}
                    onPointerCancel={() => setPressedZoneId(null)}
                    onClick={() => handleZoneTap(zone)}
                  >
                    {/* Anatomical zone paths */}
                    {spec.paths.map((pathD, idx) => (
                      <path
                        key={idx}
                        d={pathD}
                        className={tourStep === 0 && (spec.id === 'neck-front' || spec.id === 'neck-back' || spec.id === 'shoulders' || spec.id === 'upper-back') ? `tour-zone ${spec.id === 'shoulders' || spec.id === 'upper-back' ? 'tour-zone-delayed' : ''}` : undefined}
                        fill={fillColor}
                        fillOpacity={fillOpacity}
                        stroke={strokeColor}
                        strokeOpacity={strokeOpacity}
                        strokeWidth={strokeWidth}
                        strokeLinejoin="round"
                        style={{
                          transition:
                            'fill 160ms ease, fill-opacity 160ms ease, stroke 160ms ease, stroke-width 160ms ease',
                        }}
                      />
                    ))}

                    {/* Leader hairline */}
                    <line
                      x1={lineStartX}
                      y1={spec.labelY}
                      x2={spec.anchorX}
                      y2={spec.anchorY}
                      stroke={
                        isHighlighted
                          ? theme.hex
                          : isWorked
                            ? theme.hex
                            : 'var(--bf-callout-line)'
                      }
                      strokeOpacity={isHighlighted ? 1 : isWorked ? 0.55 : 1}
                      strokeWidth={isHighlighted ? 1.4 : 1}
                      strokeDasharray={isHighlighted ? undefined : '2 2.5'}
                      style={{ transition: 'stroke 160ms ease' }}
                    />

                    {/* Anchor dot on body zone */}
                    <circle
                      cx={spec.anchorX}
                      cy={spec.anchorY}
                      r={isHighlighted ? 3.5 : isWorked ? 3 : 2.5}
                      fill={
                        isSelected
                          ? '#FFFFFF'
                          : isHovered || isWorked
                            ? theme.hex
                            : 'var(--bf-zone-stroke)'
                      }
                      stroke={
                        isSelected
                          ? theme.hex
                          : isWorked
                            ? '#FFFFFF'
                            : 'var(--bf-zone-fill)'
                      }
                      strokeWidth={isSelected ? 1.8 : isWorked ? 1.2 : 1}
                      style={{ transition: 'all 160ms ease' }}
                    />
                  </g>
                );
              })}

              {/* Gentle muscle contours sit above the zones without intercepting taps. */}
              <g pointerEvents="none" fill="none" stroke="var(--bf-body-stroke)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" opacity="0.5">
                {side === 'front' ? (
                  <>
                    <path d="M 128,105 Q 135,101 143,107 M 232,105 Q 225,101 217,107" />
                    <path d="M 149,127 Q 162,139 177,133 M 211,127 Q 198,139 183,133" />
                    <path d="M 158,158 Q 165,162 173,160 M 202,158 Q 195,162 187,160 M 159,178 Q 166,181 173,179 M 201,178 Q 194,181 187,179" />
                    <path d="M 143,261 Q 150,287 155,314 M 217,261 Q 210,287 205,314 M 164,266 Q 165,291 162,318 M 196,266 Q 195,291 198,318" />
                    <path d="M 153,373 Q 158,387 157,405 M 207,373 Q 202,387 203,405" />
                  </>
                ) : (
                  <>
                    <path d="M 151,100 Q 165,104 175,116 M 209,100 Q 195,104 185,116" />
                    <path d="M 147,122 Q 151,142 164,151 M 213,122 Q 209,142 196,151" />
                    <path d="M 155,175 Q 162,189 175,194 M 205,175 Q 198,189 185,194" />
                    <path d="M 145,239 Q 154,251 175,250 M 215,239 Q 206,251 185,250" />
                    <path d="M 144,262 Q 150,291 155,321 M 216,262 Q 210,291 205,321" />
                    <path d="M 152,370 Q 145,392 157,417 M 208,370 Q 215,392 203,417" />
                  </>
                )}
              </g>
              </svg>

              {/* Coordinate-locked HTML callout labels & compact worked-zone counters */}
              <div className="pointer-events-none absolute inset-0">
                {specs.map((spec) => {
                  const zone = zones.find((z) => z.id === spec.id);
                  if (!zone) return null;

                  const zoneCount = getZoneWorkoutCount(
                    zoneWorkoutCounts,
                    zone.id
                  );
                  const isWorked = zoneCount > 0;
                  const isHovered = hoveredZoneId === zone.id;
                  const isSelected = selectedZones.some(item => item.id === zone.id);
                  const isHighlighted = isHovered || isSelected;
                  const isLeft = spec.labelSide === 'left';
                  const countText = zoneCount > 99 ? '99+' : String(zoneCount);

                  const badgeLineIndex =
                    zone.shortLabel.length === 1
                      ? 0
                      : zone.shortLabel[0].length <= zone.shortLabel[1].length
                        ? 0
                        : 1;

                  return (
                    <button
                      key={zone.id}
                      type="button"
                      aria-label={
                        isWorked
                          ? `Выбрать зону: ${zone.name} (выполнено тренировок: ${zoneCount})`
                          : `Выбрать зону: ${zone.name}`
                      }
                      aria-pressed={isSelected}
                      onMouseEnter={() => setHoveredZoneId(zone.id)}
                      onMouseLeave={() => {
                        setHoveredZoneId(null);
                        setPressedZoneId(null);
                      }}
                      onFocus={() => setHoveredZoneId(zone.id)}
                      onBlur={() => setHoveredZoneId(null)}
                      onPointerDown={() => setPressedZoneId(zone.id)}
                      onPointerUp={() => setPressedZoneId(null)}
                      onPointerCancel={() => setPressedZoneId(null)}
                      onClick={() => handleZoneTap(zone)}
                      className={`pointer-events-auto absolute -translate-y-1/2 flex flex-col justify-center rounded-lg px-1 py-1 cursor-pointer transition-[transform,background-color] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
                        isLeft ? 'items-end text-right left-[-8px] right-[75.5%]' : 'items-start text-left left-[75.5%] right-[-8px]'
                      }`}
                      style={{
                        top: `${((spec.labelY - 6) / 462) * 100}%`,
                        backgroundColor: isHighlighted
                          ? theme.hexSoftBg
                          : undefined,
                      }}
                    >
                      {zone.shortLabel.map((line, lineIdx) => (
                        <span
                          key={lineIdx}
                          className={`inline-flex items-center max-w-full ${
                            isLeft ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          <span
                            className="text-[10.5px] min-[375px]:text-[11px] min-[400px]:text-[11.5px] leading-[1.16] whitespace-nowrap transition-colors"
                            style={{
                              fontWeight: isHighlighted ? 700 : 600,
                              color: isHighlighted
                                ? activeTextColor
                                : 'var(--bf-callout-text)',
                            }}
                          >
                            {line}
                          </span>
                          {isWorked && lineIdx === badgeLineIndex && (
                            <span
                              aria-hidden="true"
                              className="text-[9.5px] min-[375px]:text-[10px] leading-none px-1.5 py-0.5 rounded-full bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 font-medium ml-1 whitespace-nowrap tabular-nums shrink-0"
                            >
                              {countText}
                            </span>
                          )}
                        </span>
                      ))}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* The reset stays in the reserved space, away from the feet and callouts. */}
        {selectedZones.length > 0 && <button
          type="button"
          onClick={() => { setHoveredZoneId(null); setPressedZoneId(null); onResetSelection(); }}
          aria-label="Сбросить выбор зон"
          className="absolute bottom-0 right-0 min-h-11 inline-flex items-center justify-center gap-1.5 rounded-full border border-orange-300 bg-white px-3 text-xs font-bold text-slate-800 shadow-md transition-colors hover:bg-orange-50 dark:border-orange-400/50 dark:bg-slate-800 dark:text-slate-50 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
        >
          <RotateCcw className="h-4 w-4 shrink-0 text-orange-700 dark:text-orange-300" aria-hidden="true" /> Сбросить
        </button>}
      </div>
      {selectedZones.length === 0 && !areQuickScenariosVisible && (
        <div className="pointer-events-none sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-10 -mt-11 flex h-11 justify-end">
          <div aria-hidden="true" className="pointer-events-none absolute -inset-x-2.5 -bottom-2 h-16 rounded-b-[24px] bg-gradient-to-t from-white via-white/90 to-transparent dark:from-slate-800 dark:via-slate-800/90" />
          <button type="button" onClick={onOpenQuickScenarios} aria-label="Быстрые сценарии" className="pointer-events-auto relative min-h-11 inline-flex items-center justify-center gap-1.5 rounded-full border border-orange-300 bg-white px-3 text-xs font-bold text-slate-800 shadow-md transition-colors hover:bg-orange-50 dark:border-orange-400/50 dark:bg-slate-800 dark:text-slate-50 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500">
            <ArrowDown className="h-4 w-4 shrink-0 text-orange-700 dark:text-orange-300" aria-hidden="true" /> Быстрые сценарии
          </button>
        </div>
      )}
      {selectedZones.length > 0 && <div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-700">
        <div className="flex flex-wrap gap-1.5" aria-label="Выбранные зоны">{selectedZones.map(zone => <button key={zone.id} type="button" onClick={() => onSelectZone(zone)} aria-label={`Убрать зону: ${zone.name}, ${zone.side === 'front' ? 'спереди' : 'сзади'}`} className="min-h-10 rounded-full border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500">{zone.name} · {zone.side === 'front' ? 'спереди' : 'сзади'} ×</button>)}</div>
        <button type="button" onClick={onBuildSelection} className={`mt-2 min-h-11 w-full rounded-xl bg-orange-700 px-3 text-sm font-bold text-white hover:bg-orange-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${zoneLimitNotice ? 'ring-2 ring-orange-400 ring-offset-2 dark:ring-offset-slate-800' : ''}`}>Собрать тренировку ({selectedZones.length}/{ZONE_SELECTION_LIMIT[mode]}) <ArrowRight className="inline h-4 w-4" aria-hidden="true" /></button>
        <div role="status" aria-live="polite" aria-atomic="true">{zoneLimitNotice && <p key={zoneLimitNotice.id} className="mt-2 rounded-lg bg-orange-50 px-3 py-2 text-xs font-medium text-orange-900 motion-safe:animate-pulse dark:bg-orange-500/15 dark:text-orange-100">{zoneLimitNotice.message}</p>}</div>
      </div>}
    </section>
  );
}
