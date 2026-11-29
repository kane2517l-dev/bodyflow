import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Lock, Sparkles, User, X } from 'lucide-react';
import { MODE_THEMES, WorkoutMode } from '../types/workout';
import {
  AvatarGender,
  SILHOUETTE_LEVELS,
  getSilhouetteImageUrl,
  getSilhouetteLevelInfo,
  pluralizeWorkoutsCount,
} from '../utils/silhouetteEvolution';

interface AvatarEvolutionModalProps {
  isOpen: boolean;
  mode: WorkoutMode;
  gender: AvatarGender;
  completedWorkouts: number;
  onChangeGender: (gender: AvatarGender) => void;
  onClose: () => void;
}

export function AvatarEvolutionModal({
  isOpen,
  mode,
  gender,
  completedWorkouts,
  onChangeGender,
  onClose,
}: AvatarEvolutionModalProps) {
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [erroredUrl, setErroredUrl] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const theme = MODE_THEMES[mode];
  const levelInfo = getSilhouetteLevelInfo(completedWorkouts);
  const imageUrl = getSilhouetteImageUrl(gender, levelInfo.level);
  const hasError = erroredUrl === imageUrl;
  const isLoaded = loadedUrl === imageUrl && !hasError;

  const accentStrong =
    mode === 'sos' ? '#EA580C' : mode === 'stretch' ? '#059669' : '#2563EB';
  const accentGlowRgba =
    mode === 'sos'
      ? 'rgba(249, 115, 22, 0.22)'
      : mode === 'stretch'
        ? 'rgba(16, 185, 129, 0.22)'
        : 'rgba(59, 130, 246, 0.24)';

  useEffect(() => {
    if (!isOpen) return;
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoadedUrl(imageUrl);
    }
  }, [imageUrl, isOpen]);

  const remainingWorkouts =
    levelInfo.nextLevelWorkouts !== null
      ? Math.max(0, levelInfo.nextLevelWorkouts - levelInfo.completedWorkouts)
      : 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="avatar-evolution-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/55 dark:bg-black/75 backdrop-blur-[3px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            className="relative z-10 w-full max-w-[404px] max-h-[90dvh] bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-700/80 rounded-[28px] shadow-[0_20px_56px_rgba(15,23,42,0.28)] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 pt-4 pb-3 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: theme.hexSoftBg }}
                >
                  <Sparkles
                    className="w-[18px] h-[18px]"
                    style={{ color: accentStrong }}
                    strokeWidth={2.2}
                  />
                </span>
                <div className="min-w-0">
                  <h2
                    id="avatar-evolution-title"
                    className="text-[17px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-tight"
                  >
                    Мой аватар
                  </h2>
                  <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    Эволюция силуэта по мере тренировок
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть окно аватара"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="px-5 pb-5 overflow-y-auto space-y-4">
              {/* Gender Toggle Row */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-[12.5px] font-bold text-slate-600 dark:text-slate-300">
                  Пол силуэта
                </span>
                <div
                  role="group"
                  aria-label="Выбор пола силуэта"
                  className="bg-slate-100 dark:bg-slate-800 border border-slate-200/75 dark:border-slate-700/75 p-0.5 rounded-xl inline-flex items-center"
                >
                  <button
                    type="button"
                    onClick={() => onChangeGender('m')}
                    aria-pressed={gender === 'm'}
                    aria-label="Мужской силуэт"
                    className={`min-w-[44px] h-8 px-3 rounded-[9px] text-[12.5px] font-extrabold transition-all focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
                      gender === 'm'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-[0_1px_3px_rgba(15,23,42,0.1)]'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    М
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeGender('f')}
                    aria-pressed={gender === 'f'}
                    aria-label="Женский силуэт"
                    className={`min-w-[44px] h-8 px-3 rounded-[9px] text-[12.5px] font-extrabold transition-all focus-visible:outline-none focus-visible:ring-2 ${theme.ringClass} ${
                      gender === 'f'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-[0_1px_3px_rgba(15,23,42,0.1)]'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    Ж
                  </button>
                </div>
              </div>

              {/* 3D Character Showcase on Solid #121212 Background with Soft Inner Illumination */}
              <div
                className="relative h-[268px] w-full rounded-2xl bg-[#121212] overflow-hidden flex items-center justify-center border border-white/10"
                style={{
                  boxShadow:
                    'inset 0 0 42px rgba(255, 255, 255, 0.06), inset 0 -24px 48px rgba(0, 0, 0, 0.45)',
                }}
              >
                {/* Soft inner ambient glow behind character */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `radial-gradient(circle at 50% 48%, ${accentGlowRgba} 0%, rgba(255, 255, 255, 0.05) 38%, rgba(18, 18, 18, 0) 72%)`,
                  }}
                />
                {/* Soft subtle floor reflection */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 w-36 h-4 rounded-full blur-md"
                  style={{ backgroundColor: accentGlowRgba }}
                />

                {/* Top-left corner level indicator inside stage */}
                <div className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 backdrop-blur-md border border-white/10 text-[11px] font-bold text-white/90">
                  <Sparkles
                    className="w-3 h-3 shrink-0"
                    style={{ color: theme.hexLight }}
                    strokeWidth={2.3}
                  />
                  <span>
                    Уровень {levelInfo.level} · {levelInfo.title}
                  </span>
                </div>

                {/* Loading placeholder shimmer */}
                {!isLoaded && !hasError && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center"
                  >
                    <div className="w-28 h-48 rounded-full bg-white/[0.04] animate-pulse blur-xl" />
                  </div>
                )}

                {/* Cloudinary 3D Avatar Image */}
                {!hasError ? (
                  <img
                    key={imageUrl}
                    ref={imgRef}
                    src={imageUrl}
                    alt={`3D-аватар: Уровень ${levelInfo.level} — ${levelInfo.title}`}
                    onLoad={() => setLoadedUrl(imageUrl)}
                    onError={() => setErroredUrl(imageUrl)}
                    className={`relative z-10 h-[92%] w-auto max-w-[85%] object-contain select-none transition-opacity duration-300 ease-out ${
                      isLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                ) : (
                  <div className="relative z-10 flex flex-col items-center justify-center text-center px-6">
                    <span className="w-16 h-16 rounded-2xl bg-white/[0.08] border border-white/10 flex items-center justify-center mb-2.5 text-white/70">
                      <User className="w-8 h-8" strokeWidth={1.7} />
                    </span>
                    <p className="text-[13px] font-bold text-white/85">
                      Уровень {levelInfo.level}: {levelInfo.title}
                    </p>
                    <p className="text-[11px] font-medium text-white/45 mt-0.5">
                      3D-силуэт загрузится, как только изображение станет доступно
                    </p>
                  </div>
                )}
              </div>

              {/* Current Level, Counter & Progress Bar */}
              <div className="bg-[#F8FAFC] dark:bg-slate-800/80 rounded-2xl p-3.5 border border-slate-200/75 dark:border-slate-700/75">
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <p className="text-[15px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">
                    Уровень {levelInfo.level}: {levelInfo.title}
                  </p>
                  <span
                    className="text-[12.5px] font-extrabold tabular-nums shrink-0"
                    style={{ color: accentStrong }}
                  >
                    {levelInfo.isMaxLevel
                      ? 'Максимум'
                      : `${levelInfo.completedWorkouts} / ${levelInfo.nextLevelWorkouts}`}
                  </span>
                </div>

                <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 tabular-nums mb-2.5">
                  Завершено: {levelInfo.completedWorkouts}{' '}
                  {pluralizeWorkoutsCount(levelInfo.completedWorkouts)}
                  {!levelInfo.isMaxLevel && (
                    <>
                      {' '}
                      · До следующего уровня:{' '}
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        {remainingWorkouts}
                      </span>
                    </>
                  )}
                </p>

                <div
                  className="h-2 w-full rounded-full bg-slate-200/85 dark:bg-slate-700/80 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={levelInfo.progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Прогресс до следующего уровня аватара"
                >
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${levelInfo.progressPercent}%`,
                      backgroundColor: accentStrong,
                    }}
                  />
                </div>
              </div>

              {/* 4 Evolution Stages List */}
              <div>
                <p className="text-[12px] font-bold text-slate-500 dark:text-slate-400 mb-2">
                  Этапы эволюции
                </p>
                <ul className="grid grid-cols-2 gap-2" aria-label="Этапы эволюции аватара">
                  {SILHOUETTE_LEVELS.map((stage) => {
                    const isUnlocked = levelInfo.level >= stage.level;
                    const isCurrent = levelInfo.level === stage.level;

                    return (
                      <li
                        key={stage.level}
                        className={`rounded-2xl p-3 border transition-colors ${
                          isCurrent
                            ? 'bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.06)]'
                            : isUnlocked
                              ? 'bg-[#F8FAFC] dark:bg-slate-800/85 border-slate-200/80 dark:border-slate-700/80'
                              : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-700/50 opacity-75'
                        }`}
                        style={
                          isCurrent
                            ? {
                                borderColor: accentStrong,
                              }
                            : undefined
                        }
                      >
                        <div className="flex items-center justify-between gap-1.5 mb-1">
                          <span
                            className={`text-[11px] font-extrabold uppercase tracking-wide ${
                              isUnlocked
                                ? 'text-slate-500 dark:text-slate-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            Уровень {stage.level}
                          </span>

                          {isUnlocked ? (
                            <span
                              className="w-5 h-5 rounded-full text-white flex items-center justify-center shrink-0"
                              style={{ backgroundColor: accentStrong }}
                              aria-label="Этап открыт"
                            >
                              <Check className="w-3 h-3" strokeWidth={3} />
                            </span>
                          ) : (
                            <span
                              className="w-5 h-5 rounded-full bg-slate-200/85 dark:bg-slate-700/80 text-slate-400 dark:text-slate-500 flex items-center justify-center shrink-0"
                              aria-label="Этап пока закрыт"
                            >
                              <Lock className="w-2.5 h-2.5" strokeWidth={2.5} />
                            </span>
                          )}
                        </div>

                        <p
                          className={`text-[13.5px] font-extrabold leading-tight ${
                            isUnlocked
                              ? 'text-slate-900 dark:text-slate-50'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {stage.title}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 tabular-nums mt-0.5">
                          {stage.rangeLabel}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
