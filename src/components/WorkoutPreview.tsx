import { BodyPosition } from '../data/exercises';
import { togglePosition } from '../utils/positionFilter';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  Clock,
  Dumbbell,
  Heart,
  ListChecks,
  Play,
  RefreshCw,
  Repeat,
  Shuffle,
  Sparkles,
  Zap,
} from 'lucide-react';
import { BodyZone, EQUIPMENT_OPTIONS, MODE_THEMES, WorkoutMode } from '../types/workout';
import { GeneratedWorkout, getSupportZone, replaceExerciseAtIndex } from '../utils/workoutGenerator';
import { unlockAudio } from '../utils/sound';

interface WorkoutPreviewProps {
  workout: GeneratedWorkout;
  positionFilter?: BodyPosition[];
  onPositionFilterChange?: (positions: BodyPosition[]) => void;
  isPositionPoolShort?: boolean;
  onOpenSupportZone?: (zone: BodyZone) => void;
  isFavorite: boolean;
  onBack: () => void;
  onReplaceExercise: (index: number) => void;
  onRebuildWorkout: () => boolean | void;
  onToggleFavorite: () => void;
  onStartWorkout: () => void;
}

function pluralizeExercises(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} упражнение`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} упражнения`;
  }
  return `${count} упражнений`;
}

function getHeaderModeLabel(mode: WorkoutMode): string {
  if (mode === 'sos') return 'Снять зажим';
  if (mode === 'stretch') return 'Растяжка';
  return 'Фитнес';
}

function formatEquipmentName(equipment: 'none' | 'bands' | 'dumbbells'): string {
  if (equipment === 'bands') return 'Резинки';
  if (equipment === 'dumbbells') return 'Гантели';
  return 'Свой вес';
}

export function WorkoutPreview({
  workout,
  positionFilter = [],
  onPositionFilterChange,
  isPositionPoolShort = false,
  onOpenSupportZone,
  isFavorite,
  onBack,
  onReplaceExercise,
  onRebuildWorkout,
  onToggleFavorite,
  onStartWorkout,
}: WorkoutPreviewProps) {
  const [expandedSlots, setExpandedSlots] = useState<Record<number, boolean>>(
    {}
  );
  const [rebuildNotice, setRebuildNotice] = useState<{ message: string; count: number } | null>(null);
  const [swappingIndex, setSwappingIndex] = useState<number | null>(null);
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>(
    {}
  );

  const supportZones = Array.from(new Map(workout.items.map(({ exercise }) => getSupportZone(workout, exercise)).filter((zone): zone is BodyZone => zone !== null).map(zone => [zone.id, zone])).values());
  const theme = MODE_THEMES[workout.mode];
  const accentStrong =
    workout.mode === 'sos'
      ? '#EA580C'
      : workout.mode === 'stretch'
        ? '#059669'
        : '#2563EB';
  const accentText =
    workout.mode === 'sos'
      ? 'var(--bf-sos-text)'
      : workout.mode === 'stretch'
        ? 'var(--bf-stretch-text)'
        : 'var(--bf-fitness-text)';

  const selectedEquipmentLabel =
    EQUIPMENT_OPTIONS.find((item) => item.id === workout.equipment)?.label ??
    'Свой вес';

  useEffect(() => {
    if (swappingIndex === null) return;
    const timer = window.setTimeout(() => setSwappingIndex(null), 320);
    return () => window.clearTimeout(timer);
  }, [swappingIndex]);

  useEffect(() => {
    if (!rebuildNotice) return;
    const timer = window.setTimeout(() => setRebuildNotice(null), 3000);
    return () => window.clearTimeout(timer);
  }, [rebuildNotice]);

  const toggleExpand = (slotIndex: number) => {
    setExpandedSlots((prev) => ({
      ...prev,
      [slotIndex]: !prev[slotIndex],
    }));
  };

  const handleReplaceClick = (
    event: React.MouseEvent<HTMLButtonElement>,
    slotIndex: number
  ) => {
    event.stopPropagation();
    setSwappingIndex(slotIndex);
    onReplaceExercise(slotIndex);
  };

  const renderModeIcon = () => {
    if (workout.mode === 'sos') {
      return <Activity className="w-3.5 h-3.5 shrink-0" strokeWidth={2.3} />;
    }
    if (workout.mode === 'stretch') {
      return <Sparkles className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />;
    }
    return <Dumbbell className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />;
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 16 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 flex flex-col min-h-dvh sm:min-h-[720px]"
    >
      {/* Top Bar with Back button */}
      <header className="sticky top-0 z-20 h-14 px-3 bg-[#F8FAFC]/92 dark:bg-slate-900/92 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2 transition-colors">
        <button
          type="button"
          onClick={onBack}
          aria-label="Вернуться к карте тела"
          className="inline-flex items-center gap-1.5 h-10 px-2.5 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2.3} />
          <span>Назад</span>
        </button>

        <span className="text-[14px] font-bold text-slate-500 dark:text-slate-400 truncate">
          Превью комплекса
        </span>

        {/* Spacer to visually center the title */}
        <div className="w-[74px] shrink-0" aria-hidden="true" />
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-4 pb-28 space-y-4">
        {/* Title & Badges Header Card */}
        <section className="bg-white dark:bg-slate-800/90 rounded-[24px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_16px_rgba(15,23,42,0.04)] p-4">
          <h1 className="text-[20px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-snug mb-3">
            {workout.title} · {getHeaderModeLabel(workout.mode)}
          </h1>

          {/* Badges: Total time, exercise count, mode (+ equipment in fitness) */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 text-slate-800 dark:text-slate-200 text-xs font-bold tabular-nums whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" strokeWidth={2.2} />
              {workout.durationMinutes} мин
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 text-slate-800 dark:text-slate-200 text-xs font-bold tabular-nums whitespace-nowrap">
              <ListChecks
                className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400"
                strokeWidth={2.2}
              />
              {pluralizeExercises(workout.items.length)}
            </span>

            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap"
              style={{
                backgroundColor: theme.hexSoftBg,
                color: accentText,
              }}
            >
              {renderModeIcon()}
              {theme.label}
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 text-xs font-semibold whitespace-nowrap">
              <Zap
                className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400"
                strokeWidth={2.2}
              />
              {workout.energyLevel === 'gentle' ? 'Мягкий темп' : 'Бодрый темп'}
            </span>

            {workout.mode === 'fitness' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 text-xs font-semibold whitespace-nowrap">
                {selectedEquipmentLabel}
              </span>
            )}
          </div>

          <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-700/70">
            <button
              type="button"
              onClick={onToggleFavorite}
              disabled={workout.items.length === 0}
              aria-pressed={isFavorite}
              className={`w-full h-10 rounded-xl border text-[13px] font-bold inline-flex items-center justify-center gap-2 active:scale-[0.985] transition-all focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
                isFavorite
                  ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/35 text-rose-600 dark:text-rose-400'
                  : 'bg-[#F8FAFC] dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Heart
                className={`w-4 h-4 shrink-0 transition-transform ${
                  isFavorite
                    ? 'fill-rose-500 text-rose-500 scale-105'
                    : 'text-slate-400 dark:text-slate-400'
                }`}
                strokeWidth={2.2}
              />
              <span>{isFavorite ? 'В избранном' : 'В избранное'}</span>
            </button>
          </div>
        </section>

        {/* Vertical Exercise Cards List */}
        <section aria-label="Упражнения комплекса" className="space-y-2.5">
          <div role="group" aria-label="Положение тела" className="space-y-1.5">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Положение тела</p>
            <div className="flex flex-wrap gap-1.5">
              {([['Любое', null], ['Сидя', 'seated'], ['Стоя', 'standing'], ['Лёжа', 'lying']] as const).map(([label, value]) => {
                const selected = value === null ? positionFilter.length === 0 : positionFilter.includes(value);
                return <button key={label} type="button" aria-pressed={selected} onClick={() => { setExpandedSlots({}); onPositionFilterChange?.(togglePosition(positionFilter, value)); }} className={`min-h-10 rounded-xl border px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${selected ? 'border-orange-700 bg-orange-700 text-white dark:border-orange-300 dark:bg-orange-300 dark:text-slate-950' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'}`}>{label}</button>;
              })}
            </div>
          </div>
          {isPositionPoolShort && <p role="status" className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{workout.items.length ? 'Показали все доступные упражнения для выбранной зоны и смежных зон.' : 'Для выбранного положения упражнений пока нет. Выберите другое положение.'}</p>}
          {supportZones.length > 0 && <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-600 dark:bg-slate-800">
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">Добавили упражнения из смежных зон, так как в выбранной зоне их немного.</p>
            <div className="mt-2 flex flex-wrap gap-1.5">{supportZones.map(zone => <button key={zone.id} type="button" onClick={() => onOpenSupportZone?.(zone)} className="min-h-10 rounded-xl border border-orange-300 bg-white px-3 text-xs font-bold text-orange-800 hover:bg-orange-50 dark:border-orange-400/50 dark:bg-slate-900 dark:text-orange-200 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500">{zone.name} →</button>)}</div>
          </div>}
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[14px] font-bold text-slate-800 dark:text-slate-200">
              Упражнения
            </h2>
            <button type="button" onClick={() => { setExpandedSlots({}); const changed = onRebuildWorkout(); setRebuildNotice(value => ({ message: changed === false ? 'Других подходящих упражнений пока нет' : 'Подобрали новые упражнения для этой зоны', count: (value?.count ?? 0) + 1 })); }} title="Подобрали новые упражнения для этой зоны" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">
              <Shuffle className="h-4 w-4" aria-hidden="true" /> Новый набор
            </button>
          </div>

          <div role="status" aria-live="polite" className="text-xs font-semibold text-slate-700 dark:text-slate-200">{rebuildNotice?.message ?? ''}</div>
          <ol className="space-y-2.5">
            {workout.items.map(({ exercise }, index) => {
              const supportZone = getSupportZone(workout, exercise);
              const isExpanded = Boolean(expandedSlots[index]);
              const isSwapping = swappingIndex === index;
              const canReplace = Boolean(replaceExerciseAtIndex(workout, index, [], positionFilter));

              return (
                <motion.li
                  key={`${index}-${exercise.id}`}
                  initial={{ opacity: 0.65, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="bg-white dark:bg-slate-800/90 rounded-[20px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_1px_5px_rgba(15,23,42,0.03)] overflow-hidden"
                >
                  {/* Clickable Card Header to expand/collapse cues */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpand(index)}
                    onKeyDown={(e) => {
                      if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        toggleExpand(index);
                      }
                    }}
                    className="w-full p-3.5 cursor-pointer select-none hover:bg-slate-50/70 dark:hover:bg-slate-700/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-400"
                  >
                    <div className="flex items-start gap-3">
                      {/* Order number */}
                      <div
                        className="w-7 h-7 rounded-xl flex items-center justify-center text-xs font-extrabold tabular-nums shrink-0 mt-0.5"
                        style={{
                          backgroundColor: theme.hexSoftBg,
                          color: accentText,
                        }}
                      >
                        {index + 1}
                      </div>

                      {/* Name + duration/reps */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-[14.5px] font-bold text-slate-900 dark:text-slate-50 leading-snug">
                            {exercise.name}
                          </h3>
                          <ChevronDown
                            className={`w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5 transition-transform duration-200 ${
                              isExpanded ? 'rotate-180 text-slate-700 dark:text-slate-200' : ''
                            }`}
                            strokeWidth={2.2}
                          />
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-2">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] font-semibold text-slate-500 dark:text-slate-400">
                            {exercise.reps ? (
                              <span
                                className="inline-flex items-center gap-1 tabular-nums font-bold"
                                style={{ color: accentText }}
                              >
                                <Repeat
                                  className="w-3.5 h-3.5"
                                  strokeWidth={2.2}
                                />
                                {exercise.reps}
                              </span>
                            ) : (
                              <span className="tabular-nums font-bold text-slate-800 dark:text-slate-200">
                                {exercise.durationSec} сек
                              </span>
                            )}

                            {exercise.reps && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="text-slate-300 dark:text-slate-600"
                                >
                                  ·
                                </span>
                                <span className="tabular-nums">
                                  {exercise.durationSec} сек
                                </span>
                              </>
                            )}

                            {supportZone && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="text-slate-300 dark:text-slate-600"
                                >
                                  ·
                                </span>
                                <span className="text-slate-600 dark:text-slate-300 font-medium">
                                  Смежная зона: {supportZone.name}
                                </span>
                              </>
                            )}
                          </div>

                          {/* Replace button */}
                          <button
                            type="button"
                            onClick={(e) => handleReplaceClick(e, index)}
                            onKeyDown={(e) => e.stopPropagation()}
                            disabled={!canReplace}
                            title={canReplace ? 'Заменить упражнение' : 'Других подходящих упражнений пока нет'}
                            aria-label={`Заменить упражнение: ${exercise.name}`}
                            className="disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5 min-h-10 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[12px] font-bold active:scale-[0.96] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 text-slate-500 dark:text-slate-400 transition-transform duration-300 ${
                                isSwapping ? 'rotate-180' : ''
                              }`}
                              strokeWidth={2.3}
                            />
                            <span>Заменить</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Collapsible Technique Cues & Details */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 pt-2.5 border-t border-slate-100 dark:border-slate-700/70 bg-[#F8FAFC]/60 dark:bg-slate-900/50 space-y-2.5">
                          {exercise.imageUrl && !failedImageIds[exercise.id] && (
                            <img
                              src={exercise.imageUrl}
                              alt={exercise.name}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedImageIds((prev) => ({
                                  ...prev,
                                  [exercise.id]: true,
                                }))
                              }
                              className="rounded-2xl border border-slate-100 dark:border-slate-700/80 h-48 sm:h-56 w-full object-contain bg-slate-50/70 dark:bg-slate-800/80 p-2 mb-3"
                            />
                          )}

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-medium text-slate-500 dark:text-slate-400">
                            <span className="tabular-nums">
                              Отдых: {exercise.restSec} сек
                            </span>
                            {workout.mode === 'fitness' && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="text-slate-300 dark:text-slate-600"
                                >
                                  ·
                                </span>
                                <span>
                                  Инвентарь:{' '}
                                  {formatEquipmentName(exercise.equipment)}
                                </span>
                              </>
                            )}
                          </div>

                          <div className="space-y-1.5">
                            <p className="text-[12px] font-bold text-slate-700 dark:text-slate-200">
                              Техника и дыхание
                            </p>
                            <ul className="space-y-1.5">
                              {exercise.cues.map((cue, cueIndex) => (
                                <li
                                  key={cueIndex}
                                  className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-2"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="font-bold select-none"
                                    style={{ color: accentText }}
                                  >
                                    —
                                  </span>
                                  <span>{cue}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 flex items-start gap-1.5 text-[12px] text-slate-500 dark:text-slate-400 leading-snug">
                            <AlertCircle
                              className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400 dark:text-slate-500"
                              strokeWidth={2}
                            />
                            <span>
                              <strong className="font-semibold text-slate-600 dark:text-slate-300">
                                Осторожно:
                              </strong>{' '}
                              {exercise.contraindications}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.li>
              );
            })}
          </ol>
        </section>
      </main>

      {/* Sticky Bottom CTA */}
      <div className="sticky bottom-0 z-20 px-4 pt-3 pb-safe bg-gradient-to-t from-[#F8FAFC] via-[#F8FAFC]/95 dark:from-slate-900 dark:via-slate-900/95 to-transparent">
        <button
          type="button"
          disabled={workout.items.length === 0}
          onClick={() => {
            unlockAudio();
            onStartWorkout();
          }}
          className="disabled:opacity-50 disabled:cursor-not-allowed w-full h-[54px] rounded-2xl text-[15.5px] font-bold text-white flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(15,23,42,0.14)] active:scale-[0.985] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
          style={{ backgroundColor: accentStrong }}
        >
          <Play className="w-[18px] h-[18px] fill-current" strokeWidth={2} />
          <span>Начать тренировку</span>
        </button>
      </div>
    </motion.div>
  );
}
