import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  Home,
  MapPin,
  Share2,
  Trophy,
} from 'lucide-react';
import { MODE_THEMES } from '../types/workout';
import { GeneratedWorkout } from '../utils/workoutGenerator';
import {
  playWorkoutCompleteChime,
  triggerCelebrationHaptic,
  triggerLightHaptic,
} from '../utils/sound';
import { VOICE_CUES, playVoiceCue, stopVoice } from '../utils/speech';
import { getRandomQuote } from '../data/quotes';
import {
  FEELING_OPTIONS,
  FeelingRating,
  SavedWorkoutRecord,
  buildWeeklyActivityData,
  calculateStreakDays,
  getLocalDayKey,
  pluralizeDays,
} from '../utils/storage';

import { AchievementStatus } from '../utils/achievements';
import {
  AvatarGender,
  SilhouetteLevelInfo,
  getSilhouetteImageUrl,
  getSilhouetteLevelInfo,
  pluralizeWorkoutsCount,
} from '../utils/silhouetteEvolution';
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
  completedWorkouts: number;
  avatarGender: AvatarGender;
  leveledUpTo?: SilhouetteLevelInfo | null;
  onSelectFeeling: (feeling: FeelingRating) => void;
  onToggleFavorite: () => void;
  onOpenAchievements: () => void;
  onOpenAvatarEvolution: () => void;
  onGoHome: () => void;
}



export function WorkoutFinishScreen({
  workout,
  streakDays,
  workoutHistory,
  isCurrentWorkoutSaved,
  isFavorite,
  shouldSpeakFinish = true,
  newlyUnlockedAchievements,
  completedWorkouts,
  avatarGender,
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

  const currentLevelInfo = useMemo(
    () => getSilhouetteLevelInfo(completedWorkouts),
    [completedWorkouts]
  );
  const prevLevelInfo = useMemo(
    () => getSilhouetteLevelInfo(Math.max(0, completedWorkouts - 1)),
    [completedWorkouts]
  );
  const didLevelUp =
    completedWorkouts > 0 && currentLevelInfo.level > prevLevelInfo.level;

  const initialProgressPercent = useMemo(() => {
    if (completedWorkouts <= 0) return currentLevelInfo.progressPercent;
    if (didLevelUp) {
      return currentLevelInfo.isMaxLevel ? prevLevelInfo.progressPercent : 0;
    }
    return prevLevelInfo.progressPercent;
  }, [completedWorkouts, didLevelUp, currentLevelInfo, prevLevelInfo]);

  const [animatedProgressPercent, setAnimatedProgressPercent] = useState<number>(
    initialProgressPercent
  );

  useEffect(() => {
    setAnimatedProgressPercent(initialProgressPercent);
    const timerId = window.setTimeout(() => {
      setAnimatedProgressPercent(currentLevelInfo.progressPercent);
    }, 150);
    return () => window.clearTimeout(timerId);
  }, [initialProgressPercent, currentLevelInfo.progressPercent]);

  const avatarImageUrl = getSilhouetteImageUrl(
    avatarGender,
    currentLevelInfo.level
  );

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

  const maxWeekMinutes = useMemo(
    () => Math.max(1, ...weeklyData.map((day) => day.minutes)),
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
      playVoiceCue(VOICE_CUES.finish);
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
      stopVoice();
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
      className="flex-1 flex flex-col justify-between min-h-dvh sm:min-h-[720px] bg-[var(--bf-bg-app)] dark:bg-slate-900 px-4 pt-4 pb-safe transition-colors"
    >
      <div className="space-y-2.5 sm:space-y-3">
        {/* Compact Hero Celebration & Summary */}
        <section className="relative bg-white dark:bg-slate-800/90 rounded-[24px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_16px_rgba(15,23,42,0.04)] p-4">
          <div className="flex items-start justify-between gap-2.5">
            {/* Title + Compact Checkmark */}
            <div className="flex items-center gap-2.5 min-w-0">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: theme.hexSoftBg }}
              >
                <CheckCircle2
                  className="w-5 h-5"
                  style={{ color: accentStrong }}
                  strokeWidth={2.4}
                />
              </motion.div>
              <div className="min-w-0">
                <h1 className="text-[19px] sm:text-[21px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-tight">
                  Отличная работа!
                </h1>
                {isCopied && (
                  <p className="text-[11px] font-bold text-orange-600 dark:text-orange-400 leading-tight mt-0.5">
                    Результат скопирован ✓
                  </p>
                )}
              </div>
            </div>

            {/* Top-Right Compact Action Icons: Favorite & Share */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  triggerLightHaptic();
                  onToggleFavorite();
                }}
                aria-pressed={isFavorite}
                aria-label={isFavorite ? 'Убрать из избранного' : 'В избранное'}
                title={isFavorite ? 'В избранном' : 'В избранное'}
                className={`w-9 h-9 rounded-full border flex items-center justify-center active:scale-90 transition-all focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
                  isFavorite
                    ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/35 text-rose-500'
                    : 'bg-slate-50 dark:bg-slate-900/70 border-slate-100 dark:border-slate-700/80 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Heart
                  className={`w-4 h-4 transition-transform ${
                    isFavorite ? 'fill-rose-500 text-rose-500 scale-105' : ''
                  }`}
                  strokeWidth={2.2}
                />
              </button>

              <button
                type="button"
                onClick={handleShareResult}
                aria-label="Поделиться результатом"
                title={isCopied ? 'Скопировано!' : 'Поделиться'}
                className={`w-9 h-9 rounded-full border flex items-center justify-center active:scale-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                  isCopied
                    ? 'bg-orange-50 dark:bg-orange-500/15 border-orange-200 dark:border-orange-500/35 text-orange-600 dark:text-orange-400'
                    : 'bg-slate-50 dark:bg-slate-900/70 border-slate-100 dark:border-slate-700/80 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {isCopied ? (
                  <Check className="w-4 h-4" strokeWidth={2.6} />
                ) : (
                  <Share2 className="w-4 h-4 text-orange-500" strokeWidth={2.2} />
                )}
              </button>
            </div>
          </div>

          {/* Compact Badges Row: Mode + Streak */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span
              className="inline-flex items-center px-2.5 py-1 rounded-full text-[11.5px] font-bold leading-none"
              style={{
                backgroundColor: theme.hexSoftBg,
                color: accentText,
              }}
            >
              {theme.shortLabel}
            </span>

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 dark:bg-orange-500/15 border border-orange-100 dark:border-orange-500/25 text-[11.5px] font-bold text-orange-700 dark:text-orange-300 leading-none tabular-nums">
              <Flame
                className="w-3 h-3 text-orange-500 fill-orange-500 shrink-0"
                strokeWidth={2}
              />
              <span>
                {effectiveStreakDays} {pluralizeDays(effectiveStreakDays)}
              </span>
            </span>
          </div>

          {/* Compact Zone + Duration / Exercise Count Bar */}
          <div className="mt-2.5 grid grid-cols-[1fr_auto] items-center gap-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-100 dark:border-slate-700/70 px-3 py-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin
                className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0"
                strokeWidth={2.2}
              />
              <span className="text-[12.5px] font-bold text-slate-800 dark:text-slate-100 truncate">
                {workout.zoneName}
              </span>
            </div>

            <div className="flex items-center gap-1 text-[12px] font-bold text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap shrink-0">
              <Clock
                className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0"
                strokeWidth={2.2}
              />
              <span>
                {workout.durationMinutes} мин • {workout.items.length} упр.
              </span>
            </div>
          </div>
        </section>

        {/* Clickable Live 3D Avatar Evolution Progress Card */}
        <motion.section
          aria-label="Прогресс эволюции 3D-аватара"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1], delay: 0.06 }}
        >
          {didLevelUp && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{
                type: 'spring',
                stiffness: 380,
                damping: 24,
                delay: 0.12,
              }}
              aria-live="polite"
              className="flex justify-center mb-1.5"
            >
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500 text-white text-[11.5px] font-extrabold tracking-tight shadow-md shadow-orange-500/25">
                ✨ Новый уровень аватара!
              </span>
            </motion.div>
          )}

          <button
            type="button"
            onClick={() => {
              triggerLightHaptic();
              onOpenAvatarEvolution();
            }}
            aria-label={`Открыть профиль и 3D-аватар. Уровень ${currentLevelInfo.level}: ${currentLevelInfo.title}`}
            className={`w-full cursor-pointer rounded-3xl p-3.5 shadow-sm hover:border-orange-300 dark:hover:border-orange-400/60 active:scale-[0.99] transition-all text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
              didLevelUp
                ? 'ring-2 ring-orange-400/50 bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-200/90 dark:from-orange-950/45 dark:to-amber-950/30 dark:border-orange-500/40'
                : 'bg-gradient-to-br from-white to-orange-50/60 border border-orange-100 dark:from-slate-800/95 dark:to-orange-950/20 dark:border-orange-500/25'
            }`}
          >
            <div className="flex items-center gap-3">
              {/* 3D Avatar Portrait */}
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-100 dark:border-slate-700/80 overflow-hidden flex-shrink-0">
                <img
                  src={avatarImageUrl}
                  alt={`3D-аватар · Уровень ${currentLevelInfo.level}: ${currentLevelInfo.title}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top scale-[1.45] translate-y-2"
                />
              </div>

              {/* Level Info & Smooth Animated Progress Bar */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[14px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-snug truncate">
                    Уровень {currentLevelInfo.level}: {currentLevelInfo.title}
                  </h2>
                  <div className="inline-flex items-center gap-0.5 shrink-0">
                    <span className="text-[11.5px] font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                      {animatedProgressPercent}%
                    </span>
                    <ChevronRight
                      className="w-4 h-4 text-orange-500 shrink-0"
                      strokeWidth={2.5}
                    />
                  </div>
                </div>

                <p className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums mt-0.5 leading-snug truncate">
                  {currentLevelInfo.isMaxLevel ||
                  currentLevelInfo.nextLevelWorkouts === null
                    ? `${currentLevelInfo.completedWorkouts} ${pluralizeWorkoutsCount(currentLevelInfo.completedWorkouts)} · Макс. уровень`
                    : `${currentLevelInfo.completedWorkouts} / ${currentLevelInfo.nextLevelWorkouts} до Уровня ${currentLevelInfo.level + 1}`}
                </p>

                <div
                  className="mt-2 w-full h-2 rounded-full bg-orange-100/90 dark:bg-slate-700/80 overflow-hidden"
                  role="progressbar"
                  aria-label="Прогресс до следующего уровня аватара"
                  aria-valuenow={animatedProgressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="bg-orange-500 rounded-full h-2 transition-all duration-1000 ease-out"
                    style={{ width: `${animatedProgressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {didLevelUp && (
              <p className="mt-2.5 pt-2 border-t border-orange-200/70 dark:border-orange-500/25 text-[12px] font-bold text-orange-700 dark:text-orange-300 text-center leading-snug">
                Ваш 3D-персонаж перешёл на новый этап эволюции!
              </p>
            )}
          </button>
        </motion.section>

        {/* Compact Feeling Check-In */}
        <section
          aria-labelledby="checkin-heading"
          className="bg-white dark:bg-slate-800/90 rounded-[24px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_16px_rgba(15,23,42,0.04)] p-3.5"
        >
          <div className="flex items-baseline justify-between gap-2 mb-2.5">
            <h2
              id="checkin-heading"
              className="text-[14px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-snug"
            >
              Как ощущения в этой зоне сейчас?
            </h2>
            {selectedFeeling && (
              <span className="text-[11px] font-bold text-orange-600 dark:text-orange-400 shrink-0">
                Сохранено ✓
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {FEELING_OPTIONS.map((option) => {
              const isSelected = selectedFeeling === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleChooseFeeling(option.id)}
                  aria-pressed={isSelected}
                  className={`relative rounded-2xl border py-2.5 px-2 flex flex-col items-center justify-center gap-1 text-center transition-all duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
                    isSelected
                      ? 'shadow-[0_3px_12px_rgba(15,23,42,0.07)]'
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
                      className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full flex items-center justify-center text-white"
                      style={{ backgroundColor: accentStrong }}
                    >
                      <Check className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                  )}

                  <span
                    className="text-[22px] leading-none select-none"
                    role="img"
                    aria-hidden="true"
                  >
                    {option.emoji}
                  </span>

                  <span
                    className="text-[11px] font-bold leading-tight"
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
        </section>

        {/* Newly Unlocked Achievements Celebration */}
        {newlyUnlockedAchievements.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            aria-labelledby="unlocked-achievements-heading"
            className="bg-white dark:bg-slate-800/90 rounded-[24px] border border-amber-200/85 dark:border-amber-500/35 shadow-[0_4px_20px_rgba(245,158,11,0.08)] p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 mb-2.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-7 h-7 rounded-xl bg-amber-100/90 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Trophy className="w-3.5 h-3.5" strokeWidth={2.2} />
                </span>
                <h2
                  id="unlocked-achievements-heading"
                  className="text-[13px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-snug"
                >
                  {newlyUnlockedAchievements.length === 1
                    ? 'Новое достижение!'
                    : `Новые достижения (${newlyUnlockedAchievements.length})`}
                </h2>
              </div>

              <button
                type="button"
                onClick={onOpenAchievements}
                className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>Все достижения</span>
                <ChevronRight
                  className="w-3.5 h-3.5 shrink-0"
                  strokeWidth={2.4}
                />
              </button>
            </div>

            <ul className="space-y-1.5">
              {newlyUnlockedAchievements.map((item) => {
                const style = getAchievementAccentStyle(item.accent);
                return (
                  <li
                    key={item.id}
                    className="flex items-center gap-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/70 p-2.5"
                  >
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconText}`}
                    >
                      <AchievementGlyph icon={item.icon} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                        {item.title}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </motion.section>
        )}

        {/* Compact 7-Day Activity Strip */}
        <section
          aria-labelledby="weekly-activity-heading"
          className="bg-white dark:bg-slate-800/90 rounded-[24px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_16px_rgba(15,23,42,0.04)] p-3.5"
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2
              id="weekly-activity-heading"
              className="text-[13.5px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-tight"
            >
              Активность за 7 дней
            </h2>
            <span className="text-[12px] font-bold text-orange-600 dark:text-orange-400 tabular-nums whitespace-nowrap shrink-0">
              {totalWeekMinutes} мин • {activeDaysCount}/7 дн.
            </span>
          </div>

          <div
            className="grid grid-cols-7 gap-1.5 items-end"
            aria-label="Активность по дням за последние 7 дней"
          >
            {weeklyData.map((day) => {
              const isActive = day.minutes > 0;
              const barHeightPx = isActive
                ? Math.max(
                    20,
                    Math.round((day.minutes / maxWeekMinutes) * 36)
                  )
                : 8;

              return (
                <div
                  key={day.dayKey}
                  title={`${day.fullLabel}: ${day.minutes} мин`}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="h-9 w-full flex items-end justify-center">
                    <div
                      className={`w-full max-w-[34px] rounded-lg flex items-center justify-center transition-all duration-500 ${
                        isActive
                          ? day.isToday
                            ? 'bg-orange-500 text-white shadow-[0_2px_8px_rgba(249,115,22,0.3)]'
                            : 'bg-orange-400/85 dark:bg-orange-500/80 text-white'
                          : 'bg-slate-100 dark:bg-slate-700/70'
                      }`}
                      style={{ height: `${barHeightPx}px` }}
                    >
                      {isActive && (
                        <span className="text-[10px] font-extrabold tabular-nums leading-none">
                          {day.minutes}
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`text-[10.5px] leading-none ${
                      day.isToday
                        ? 'font-extrabold text-slate-900 dark:text-slate-50'
                        : 'font-semibold text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {day.shortLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Minimal Borderless Motivational Quote */}
        <p
          aria-label="Цитата дня"
          className="text-xs text-slate-400 dark:text-slate-500 italic text-center py-1 px-2 leading-relaxed"
        >
          «{finishQuote}»
        </p>
      </div>

      {/* Pinned Single Primary CTA: "На главную" */}
      <div className="sticky bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 pt-2.5">
        <button
          type="button"
          onClick={onGoHome}
          className="w-full h-[50px] rounded-2xl text-[15px] font-bold bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 active:scale-[0.985] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
        >
          <Home className="w-[18px] h-[18px]" strokeWidth={2.2} />
          <span>На главную</span>
        </button>
      </div>
    </motion.div>
  );
}
