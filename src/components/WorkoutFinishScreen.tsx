import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  BarChart3,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  Home,
  MapPin,
  Quote,
  Share2,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MODE_THEMES } from '../types/workout';
import { GeneratedWorkout } from '../utils/workoutGenerator';
import {
  playWorkoutCompleteChime,
  triggerCelebrationHaptic,
  triggerLightHaptic,
} from '../utils/sound';
import { speakRussian, stopSpeech } from '../utils/speech';
import { getRandomQuote } from '../data/quotes';
import {
  FEELING_OPTIONS,
  FeelingRating,
  SavedWorkoutRecord,
  WeeklyActivityDay,
  buildWeeklyActivityData,
  calculateStreakDays,
  getLocalDayKey,
  pluralizeDays,
} from '../utils/storage';

import { AchievementStatus } from '../utils/achievements';
import { SilhouetteLevelInfo } from '../utils/silhouetteEvolution';
import {
  AchievementGlyph,
  getAchievementAccentStyle,
} from './AchievementsView';

interface WorkoutFinishScreenProps {
  workout: GeneratedWorkout;
  streakDays: number;
  workoutHistory: SavedWorkoutRecord[];
  isCurrentWorkoutSaved: boolean;
  isFavorite: boolean;
  shouldSpeakFinish?: boolean;
  newlyUnlockedAchievements: AchievementStatus[];
  leveledUpTo: SilhouetteLevelInfo | null;
  onSelectFeeling: (feeling: FeelingRating) => void;
  onToggleFavorite: () => void;
  onOpenAchievements: () => void;
  onOpenAvatarEvolution: () => void;
  onGoHome: () => void;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: WeeklyActivityDay }>;
  accentText: string;
}

function WeeklyActivityTooltip({
  active,
  payload,
  accentText,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;

  return (
    <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm border border-slate-200/90 dark:border-slate-700 rounded-xl shadow-[0_6px_20px_rgba(15,23,42,0.1)] px-2.5 py-1.5 text-left">
      <p className="text-[11px] font-bold text-slate-400 dark:text-slate-400 leading-tight">
        {item.fullLabel}
      </p>
      <p
        className="text-[13px] font-extrabold tabular-nums leading-snug"
        style={{
          color: item.minutes > 0 ? accentText : 'var(--bf-text-muted)',
        }}
      >
        {item.minutes} мин
      </p>
      {item.sessions > 0 && (
        <p className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
          {item.sessions === 1
            ? '1 тренировка'
            : item.sessions >= 2 && item.sessions <= 4
              ? `${item.sessions} тренировки`
              : `${item.sessions} тренировок`}
        </p>
      )}
    </div>
  );
}

export function WorkoutFinishScreen({
  workout,
  streakDays,
  workoutHistory,
  isCurrentWorkoutSaved,
  isFavorite,
  shouldSpeakFinish = true,
  newlyUnlockedAchievements,
  leveledUpTo,
  onSelectFeeling,
  onToggleFavorite,
  onOpenAchievements,
  onOpenAvatarEvolution,
  onGoHome,
}: WorkoutFinishScreenProps) {
  const [selectedFeeling, setSelectedFeeling] = useState<FeelingRating | null>(
    null
  );
  const [finishQuote] = useState<string>(() => getRandomQuote());
  const [isCopied, setIsCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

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
  const accentSoftBar =
    workout.mode === 'sos'
      ? '#FDBA74'
      : workout.mode === 'stretch'
        ? '#6EE7B7'
        : '#93C5FD';

  const weeklyData = useMemo(
    () =>
      buildWeeklyActivityData(
        workoutHistory,
        isCurrentWorkoutSaved ? 0 : workout.durationMinutes
      ),
    [workoutHistory, isCurrentWorkoutSaved, workout.durationMinutes]
  );

  const totalWeekMinutes = useMemo(
    () => weeklyData.reduce((sum, day) => sum + day.minutes, 0),
    [weeklyData]
  );

  const activeDaysCount = useMemo(
    () => weeklyData.filter((day) => day.minutes > 0).length,
    [weeklyData]
  );

  const effectiveStreakDays = useMemo(() => {
    if (isCurrentWorkoutSaved) return streakDays;
    const todayKey = getLocalDayKey(new Date());
    const hasToday = workoutHistory.some((r) => r.dayKey === todayKey);
    if (hasToday) return streakDays;
    return calculateStreakDays([
      {
        id: 'pending-today',
        dateISO: new Date().toISOString(),
        dayKey: todayKey,
        title: workout.title,
        zoneName: workout.zoneName,
        mode: workout.mode,
        durationMinutes: workout.durationMinutes,
        exerciseCount: workout.items.length,
        feeling: 'slightly_better',
      },
      ...workoutHistory,
    ]);
  }, [isCurrentWorkoutSaved, streakDays, workoutHistory, workout]);

  useEffect(() => {
    triggerCelebrationHaptic();
    playWorkoutCompleteChime();
    if (shouldSpeakFinish) {
      speakRussian('Тренировка завершена. Отличная работа!');
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const palette =
      workout.mode === 'sos'
        ? ['#F97316', '#FB923C', '#FDBA74', '#FDE047', '#FFFFFF']
        : workout.mode === 'stretch'
          ? ['#10B981', '#34D399', '#6EE7B7', '#38BDF8', '#FFFFFF']
          : ['#2563EB', '#60A5FA', '#93C5FD', '#818CF8', '#FFFFFF'];

    let sideBurstTimer: number | null = null;

    if (!prefersReducedMotion) {
      try {
        void confetti({
          particleCount: 55,
          spread: 68,
          startVelocity: 36,
          origin: { x: 0.5, y: 0.36 },
          colors: palette,
          disableForReducedMotion: true,
          zIndex: 60,
        });

        sideBurstTimer = window.setTimeout(() => {
          try {
            void confetti({
              particleCount: 28,
              angle: 60,
              spread: 52,
              startVelocity: 32,
              origin: { x: 0.08, y: 0.62 },
              colors: palette,
              disableForReducedMotion: true,
              zIndex: 60,
            });
            void confetti({
              particleCount: 28,
              angle: 120,
              spread: 52,
              startVelocity: 32,
              origin: { x: 0.92, y: 0.62 },
              colors: palette,
              disableForReducedMotion: true,
              zIndex: 60,
            });
          } catch {
            // Ignore canvas errors in restricted environments
          }
        }, 220);
      } catch {
        // Ignore canvas errors in restricted environments
      }
    }

    return () => {
      stopSpeech();
      if (sideBurstTimer !== null) {
        window.clearTimeout(sideBurstTimer);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      try {
        confetti.reset();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [shouldSpeakFinish, workout.mode]);

  const handleChooseFeeling = (feeling: FeelingRating) => {
    triggerLightHaptic();
    setSelectedFeeling(feeling);
    onSelectFeeling(feeling);
  };

  const copyTextWithFallback = async (text: string): Promise<void> => {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch {
        // Fall through to execCommand fallback
      }
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
    } finally {
      document.body.removeChild(textarea);
    }
  };

  const showCopiedState = () => {
    setIsCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setIsCopied(false);
      copyTimerRef.current = null;
    }, 2000);
  };

  const handleShareResult = async () => {
    triggerLightHaptic();
    const shareText = `Выполнил(а) комплекс «${workout.zoneName} · ${theme.shortLabel}» (${workout.durationMinutes} мин) в BodyFlow. Моя серия: ${effectiveStreakDays} дн. 🔥`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'BodyFlow',
          text: shareText,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Fallback to clipboard if native share is unavailable or blocked in this context
      }
    }

    try {
      await copyTextWithFallback(shareText);
      showCopiedState();
    } catch {
      // Ignore unexpected clipboard errors
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.985 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 flex flex-col justify-between min-h-dvh sm:min-h-[720px] bg-[var(--bf-bg-app)] dark:bg-slate-900 px-4 pt-7 pb-safe transition-colors"
    >
      <div className="space-y-4">
        {/* Hero Celebration & Summary */}
        <section className="bg-white dark:bg-slate-800/90 rounded-[26px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_18px_rgba(15,23,42,0.04)] p-5 text-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="w-16 h-16 rounded-[22px] mx-auto mb-3.5 flex items-center justify-center"
            style={{ backgroundColor: theme.hexSoftBg }}
          >
            <CheckCircle2
              className="w-8 h-8"
              style={{ color: accentStrong }}
              strokeWidth={2.2}
            />
          </motion.div>

          <p className="text-xs font-bold mb-1" style={{ color: accentText }}>
            {theme.label}
          </p>

          <h1 className="text-[24px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-tight mb-4">
            Отличная работа!
          </h1>

          {/* Level-Up Celebration Badge */}
          {leveledUpTo && (
            <motion.button
              type="button"
              onClick={onOpenAvatarEvolution}
              initial={{ opacity: 0, scale: 0.9, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{
                type: 'spring',
                stiffness: 380,
                damping: 22,
                delay: 0.12,
              }}
              aria-live="polite"
              className="w-full mb-4 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white px-4 py-3 shadow-[0_8px_24px_rgba(249,115,22,0.3)] flex items-center justify-between gap-2.5 text-left active:scale-[0.985] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-white" strokeWidth={2.3} />
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-extrabold leading-tight tracking-tight">
                    Новый уровень разблокирован!
                  </p>
                  <p className="text-[12px] font-semibold text-white/90 leading-snug mt-0.5">
                    Уровень {leveledUpTo.level}: {leveledUpTo.title} · Посмотреть аватар
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-white/90 shrink-0" strokeWidth={2.4} />
            </motion.button>
          )}

          {/* Brief summary: Zone + Duration */}
          <div className="grid grid-cols-2 gap-2.5 text-left">
            <div className="bg-[#F8FAFC] dark:bg-slate-900/70 rounded-2xl border border-slate-200/70 dark:border-slate-700/70 p-3">
              <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-400 dark:text-slate-500 mb-1">
                <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                <span>Зона</span>
              </div>
              <p className="text-[14px] font-extrabold text-slate-900 dark:text-slate-50 leading-snug line-clamp-2">
                {workout.zoneName}
              </p>
            </div>

            <div className="bg-[#F8FAFC] dark:bg-slate-900/70 rounded-2xl border border-slate-200/70 dark:border-slate-700/70 p-3">
              <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-400 dark:text-slate-500 mb-1">
                <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                <span>Длительность</span>
              </div>
              <p className="text-[14px] font-extrabold text-slate-900 dark:text-slate-50 tabular-nums leading-snug">
                {workout.durationMinutes} мин
              </p>
              <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                {workout.items.length} упр.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerLightHaptic();
              onToggleFavorite();
            }}
            aria-pressed={isFavorite}
            className={`mt-3.5 w-full h-11 rounded-2xl border text-[13.5px] font-bold inline-flex items-center justify-center gap-2 active:scale-[0.985] transition-all focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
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
        </section>

        {/* Feeling Check-In */}
        <section
          aria-labelledby="checkin-heading"
          className="bg-white dark:bg-slate-800/90 rounded-[26px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_18px_rgba(15,23,42,0.04)] p-5"
        >
          <h2
            id="checkin-heading"
            className="text-[16.5px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight text-center mb-1"
          >
            Как ощущения в этой зоне сейчас?
          </h2>
          <p className="text-xs font-medium text-slate-400 dark:text-slate-500 text-center mb-4">
            {selectedFeeling
              ? 'Оценка сохранена в историю тренировок'
              : 'Выберите оценку, чтобы сохранить результат'}
          </p>

          <div className="grid grid-cols-3 gap-2.5">
            {FEELING_OPTIONS.map((option) => {
              const isSelected = selectedFeeling === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleChooseFeeling(option.id)}
                  aria-pressed={isSelected}
                  className={`relative min-h-[104px] rounded-2xl border px-2 py-3 flex flex-col items-center justify-center gap-2 text-center transition-all duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
                    isSelected
                      ? 'shadow-[0_4px_14px_rgba(15,23,42,0.08)]'
                      : 'bg-[#F8FAFC] dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                  style={
                    isSelected
                      ? {
                          backgroundColor: theme.hexSoftBg,
                          borderColor: theme.hex,
                        }
                      : undefined
                  }
                >
                  {isSelected && (
                    <span
                      className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center text-white"
                      style={{ backgroundColor: accentStrong }}
                    >
                      <Check className="w-3 h-3" strokeWidth={3} />
                    </span>
                  )}

                  <span
                    className="text-[30px] leading-none select-none"
                    role="img"
                    aria-hidden="true"
                  >
                    {option.emoji}
                  </span>

                  <span
                    className="text-[12px] font-bold leading-tight"
                    style={{
                      color: isSelected
                        ? accentText
                        : 'var(--bf-text-secondary)',
                    }}
                  >
                    {option.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Saved Streak Confirmation */}
          {selectedFeeling && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-center gap-2 text-[13px] font-bold text-slate-700 dark:text-slate-300"
            >
              <Flame
                className="w-4 h-4 text-orange-500 fill-orange-500 shrink-0"
                strokeWidth={2}
              />
              <span>
                Сохранено · Серия:{' '}
                <span className="tabular-nums text-slate-900 dark:text-slate-50">
                  {streakDays} {pluralizeDays(streakDays)}
                </span>
              </span>
            </motion.div>
          )}
        </section>

        {/* Newly Unlocked Achievements Celebration */}
        {newlyUnlockedAchievements.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            aria-labelledby="unlocked-achievements-heading"
            className="bg-white dark:bg-slate-800/90 rounded-[26px] border border-amber-200/85 dark:border-amber-500/35 shadow-[0_4px_20px_rgba(245,158,11,0.08)] p-4.5 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 mb-3">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-100/90 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4" strokeWidth={2.2} />
                </span>
                <h2
                  id="unlocked-achievements-heading"
                  className="text-[13px] sm:text-[14.5px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-snug"
                >
                  {newlyUnlockedAchievements.length === 1
                    ? 'Новое достижение!'
                    : `Новые достижения (${newlyUnlockedAchievements.length})`}
                </h2>
              </div>

              <button
                type="button"
                onClick={onOpenAchievements}
                className="inline-flex items-center gap-0.5 text-[11.5px] sm:text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>Все достижения</span>
                <ChevronRight
                  className="w-3.5 h-3.5 shrink-0"
                  strokeWidth={2.4}
                />
              </button>
            </div>

            <ul className="space-y-2">
              {newlyUnlockedAchievements.map((item) => {
                const style = getAchievementAccentStyle(item.accent);
                return (
                  <li
                    key={item.id}
                    className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/70 p-3"
                  >
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconText}`}
                    >
                      <AchievementGlyph icon={item.icon} className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                        {item.title}
                      </p>
                      <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </motion.section>
        )}

        {/* Weekly Activity Chart (Last 7 Days) */}
        <section
          aria-labelledby="weekly-activity-heading"
          className="bg-white dark:bg-slate-800/90 rounded-[26px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_18px_rgba(15,23,42,0.04)] p-4.5 sm:p-5"
        >
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: theme.hexSoftBg }}
              >
                <BarChart3
                  className="w-4 h-4"
                  style={{ color: accentStrong }}
                  strokeWidth={2.2}
                />
              </span>
              <div className="min-w-0">
                <h2
                  id="weekly-activity-heading"
                  className="text-[14.5px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-tight"
                >
                  Активность за 7 дней
                </h2>
                <p className="text-[11.5px] font-medium text-slate-400 dark:text-slate-500 tabular-nums mt-0.5">
                  Активных дней: {activeDaysCount} из 7
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <p
                className="text-[18px] font-extrabold tabular-nums leading-none"
                style={{ color: accentText }}
              >
                {totalWeekMinutes} мин
              </p>
              <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 mt-1">
                за неделю
              </p>
            </div>
          </div>

          <div
            className="w-full h-[144px]"
            aria-label="График минут активности за последние 7 дней"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weeklyData}
                margin={{ top: 18, right: 2, left: 2, bottom: 0 }}
                barCategoryGap="24%"
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--bf-chart-grid)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="shortLabel"
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  tick={({ x, y, payload, index }) => {
                    const day = weeklyData[index];
                    const isToday = day?.isToday;
                    return (
                      <text
                        x={x}
                        y={Number(y) + 12}
                        textAnchor="middle"
                        fill={
                          isToday
                            ? 'var(--bf-chart-today)'
                            : 'var(--bf-chart-day)'
                        }
                        fontSize={11.5}
                        fontWeight={isToday ? 800 : 600}
                      >
                        {payload.value}
                      </text>
                    );
                  }}
                />
                <YAxis
                  hide
                  domain={[0, (dataMax: number) => Math.max(dataMax + 5, 15)]}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.14)', radius: 8 }}
                  content={<WeeklyActivityTooltip accentText={accentText} />}
                />
                <Bar
                  dataKey="minutes"
                  radius={[8, 8, 4, 4]}
                  maxBarSize={26}
                  background={{ fill: 'var(--bf-chart-track)', radius: 8 }}
                  isAnimationActive
                  animationDuration={550}
                >
                  {weeklyData.map((entry) => (
                    <Cell
                      key={entry.dayKey}
                      fill={
                        entry.minutes <= 0
                          ? 'transparent'
                          : entry.isToday
                            ? accentStrong
                            : accentSoftBar
                      }
                    />
                  ))}
                  <LabelList
                    dataKey="minutes"
                    position="top"
                    offset={5}
                    formatter={(val: unknown) => {
                      const num = typeof val === 'number' ? val : Number(val);
                      return num > 0 ? `${num}` : '';
                    }}
                    style={{
                      fontSize: '10.5px',
                      fontWeight: 700,
                      fill: 'var(--bf-chart-label)',
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        {/* Motivational Quote Card */}
        <section
          aria-label="Цитата дня"
          className="relative overflow-hidden bg-white dark:bg-slate-800/90 rounded-[26px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_18px_rgba(15,23,42,0.04)] p-5"
        >
          <div className="flex items-start gap-3.5">
            <span
              className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 mt-0.5"
              style={{ backgroundColor: theme.hexSoftBg }}
            >
              <Quote
                className="w-4 h-4"
                style={{ color: accentStrong }}
                strokeWidth={2.3}
              />
            </span>
            <blockquote className="min-w-0">
              <p className="text-[14.5px] font-semibold italic text-slate-800 dark:text-slate-100 leading-relaxed">
                «{finishQuote}»
              </p>
            </blockquote>
          </div>
        </section>
      </div>

      {/* Bottom CTAs: "Поделиться результатом" & "На главную" */}
      <div className="pt-5 pb-2 space-y-2.5">
        <button
          type="button"
          onClick={handleShareResult}
          className="w-full h-[52px] rounded-2xl text-[15px] font-bold bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200/90 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/80 flex items-center justify-center gap-2 shadow-[0_2px_12px_rgba(15,23,42,0.04)] active:scale-[0.985] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
        >
          {isCopied ? (
            <span style={{ color: accentText }}>Скопировано! ✓</span>
          ) : (
            <>
              <Share2
                className="w-[17px] h-[17px] shrink-0"
                style={{ color: accentStrong }}
                strokeWidth={2.2}
              />
              <span>Поделиться результатом</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onGoHome}
          className="w-full h-[54px] rounded-2xl text-[15.5px] font-bold text-white flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(15,23,42,0.14)] active:scale-[0.985] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
          style={{ backgroundColor: accentStrong }}
        >
          <Home className="w-[18px] h-[18px]" strokeWidth={2.2} />
          <span>На главную</span>
        </button>
      </div>
    </motion.div>
  );
}
